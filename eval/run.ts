// Replays every episode under three policies and scores them.
//   standalone      no purchases; plans on the public upper bound (the safe public plan)
//   fixed_purchase  always buys stress-a, then plans on its answer
//   teraan          lib/agent/policy.ts decides whether to buy, what, and from whom
//   teraan_ai       (v2 only) Gemini proposes purchases and plans, lib/agent/proposer.ts gates them
// Seller answers come from the real sealed seller code run in the same QuickJS sandbox.
// Usage: npx tsx eval/run.ts [v1|v2] [dev|test|all]
import { execSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import "../scripts/env";
import { methodSource } from "../lib/harness/run";
import { runInSandbox } from "../lib/harness/sandbox";
import { bestPlan, buildPlan, exitInput, exitQuestion, HBAR_IN_UNITS, publicUniCap, lpUsdcExact, otherUsdc, publicPeakLp as publicPeakLpOf, round, stressInput, stressQuestion, unitsToReduce } from "../lib/agent/policy";
import { chooseSeller } from "../lib/agent/market";
import { acceptBuy, acceptPlan, proposeBuy, proposePlan } from "../lib/agent/proposer";
import type { ResolvedListing } from "../lib/ens/read";
import type { Mandate, Plan, Snapshot } from "../lib/agent/types";
import type { Episode } from "./generate";

const EXIT_PRICE_UNITS = 0.5 * HBAR_IN_UNITS;
const CATALOG = [
  { name: "stress-a.teraan.eth", service: "stress_test", price: "0.3 HBAR", etaSec: 20, scenarios: ["fixed_shock"] },
  { name: "stress-b.teraan.eth", service: "stress_test", price: "0.6 HBAR", etaSec: 40, scenarios: ["fixed_shock", "path_replay"] },
  { name: "exit.teraan.eth", service: "exit_plan", price: "0.5 HBAR", etaSec: 30, scenarios: ["multi_size_quotes"] },
].map((c) => ({ ...c, status: "active", proofValid: true, coverage: { chains: [], assets: ["USDC"], scenarios: c.scenarios } })) as unknown as ResolvedListing[];

// Quote ladders from an impact model calibrated to live testnet quotes:
// SaucerSwap 30 USDC moves about 0.17%, Uniswap 150 USDC about 1.04%. Depth scales both.
function ladder(sizes: number[], refPerUnit: number, impactPerUnit: number, depth: number) {
  return sizes.map((x) => ({ in: x, out: x * refPerUnit * Math.max(0, 1 - (impactPerUnit / depth) * x) }));
}

function snapshotOf(e: Episode): Snapshot {
  const { p, L, pa, pb } = e.start;
  const lp = { L, pa, pb, p };
  const s = Math.sqrt(p);
  return {
    id: e.id, takenAt: new Date().toISOString(),
    hedera: { account: "sim", evm: "sim", usdc: e.start.hederaUsdc, hbar: 1000, usdcToHbar: ladder([1, 5, 10, 20, 30, 50, 80], 0.625, 0.0017 / 30, e.liquidity.hederaDepth), hbarPerUsdc: 0.625 },
    unichain: { block: "0", tokenId: "0", walletUsdc: e.start.walletUsdc, lp, lpUsdc: L * (s - Math.sqrt(pa)), lpEth: L * (1 / s - 1 / Math.sqrt(pb)), usdcToWeth: ladder([1, 10, 25, 50, 100, 150, 250], 1 / p, 0.0104 / 150, e.liquidity.uniswapDepth) },
  };
}
function mandateOf(e: Episode): Mandate {
  return {
    id: e.id, revision: 1,
    goal: { asset: "USDC", maxUnits: e.mandate.maxUnits, horizonHours: 24, stressShocksPct: e.mandate.shocksPct, requiredScenarios: e.mandate.requirePath ? ["fixed_shock", "path_replay"] : ["fixed_shock"] },
    limits: { maxSellUnits: e.mandate.maxSellUnits, maxSlippageBps: e.mandate.maxSlippageBps, sizeToleranceUnits: e.mandate.toleranceUnits, allowedActions: ["uni_decrease_lp", "uni_swap", "saucer_swap"], quoteMaxAgeSec: 600 },
    serviceBudget: { perCallHbar: 1, perSessionHbar: 1.5 },
  };
}

const SRC: Record<string, string> = {};
async function seller(label: string, input: unknown) {
  SRC[label] ??= methodSource(label);
  return (await runInSandbox(SRC[label], input)).result as Record<string, unknown>;
}

type Outcome = { mode: string; plan: Plan; feesHbar: number; bought: string[]; ai?: { step: string; overridden: boolean; note: string }[] };

async function decideTeraan(s: Snapshot, m: Mandate, seed: number): Promise<Outcome> {
  const q1 = stressQuestion(s, m);
  let peak = q1.bounds.hi, peakLp = Math.max(0, peak - otherUsdc(s)), fees = 0;
  const bought: string[] = [];
  if (q1.material) {
    const { chosen } = chooseSeller(CATALOG, "stress_test", m, fees);
    if (chosen) {
      const r = await seller(chosen.name.split(".")[0], stressInput(s, m, seed)) as { peakTotal: number; scenarios: { lpUsdc: number }[] };
      peak = r.peakTotal; peakLp = Math.max(...r.scenarios.map((x) => x.lpUsdc));
      fees += Number(chosen.price.split(" ")[0]); bought.push(chosen.name);
    }
  }
  let plan = bestPlan(s, m, peak, peakLp, publicUniCap(s, m, peakLp)).best;
  if (unitsToReduce(peak, m) > 0) {
    const q2 = exitQuestion(s, m, peak, peakLp, EXIT_PRICE_UNITS);
    if (q2.material) {
      const { chosen } = chooseSeller(CATALOG, "exit_plan", m, fees);
      if (chosen) {
        const r = await seller("exit", exitInput(s, m, unitsToReduce(peak, m), peakLp)) as { feasible: boolean; steps?: { chain: string; amountIn: number }[] };
        fees += Number(chosen.price.split(" ")[0]); bought.push(chosen.name);
        if (r.feasible && r.steps) {
          const u = r.steps.find((x) => x.chain === "unichain")?.amountIn ?? 0, h = r.steps.find((x) => x.chain === "hedera")?.amountIn ?? 0;
          const p2 = buildPlan("seller split", s, m, peak, peakLp, u, h);
          if (p2.feasible && !(plan.feasible && plan.estCostUnits < p2.estCostUnits)) plan = p2;
        }
      }
    }
  }
  return { mode: "teraan", plan, feesHbar: fees, bought };
}


async function decideTeraanAi(s: Snapshot, m: Mandate, seed: number): Promise<Outcome> {
  const ai: NonNullable<Outcome["ai"]> = [];
  const q1 = stressQuestion(s, m);
  let peak = q1.bounds.hi, peakLp = publicPeakLpOf(s, peak), fees = 0;
  const bought: string[] = [];
  {
    const { chosen, verdicts } = chooseSeller(CATALOG, "stress_test", m, fees);
    const g = acceptBuy(await proposeBuy({ question: q1, mandate: m, offers: verdicts, spentHbar: fees }), verdicts, { material: q1.material, chosen: chosen?.name ?? null });
    ai.push({ step: "buy_stress_test", overridden: g.overridden, note: g.note });
    const pick = CATALOG.find((c) => c.name === g.value);
    if (pick) {
      const r = await seller(pick.name.split(".")[0], stressInput(s, m, seed)) as { peakTotal: number; scenarios: { lpUsdc: number }[] };
      peak = r.peakTotal; peakLp = Math.max(...r.scenarios.map((x) => x.lpUsdc));
      fees += Number(pick.price.split(" ")[0]); bought.push(pick.name);
    }
  }
  let { best: plan, candidates } = bestPlan(s, m, peak, peakLp, publicUniCap(s, m, peakLp));
  if (unitsToReduce(peak, m) > 0) {
    const q2 = exitQuestion(s, m, peak, peakLp, EXIT_PRICE_UNITS);
    const { chosen, verdicts } = chooseSeller(CATALOG, "exit_plan", m, fees);
    const g = acceptBuy(await proposeBuy({ question: q2, mandate: m, offers: verdicts, spentHbar: fees }), verdicts, { material: q2.material, chosen: chosen?.name ?? null });
    ai.push({ step: "buy_exit_plan", overridden: g.overridden, note: g.note });
    if (g.value) {
      const r = await seller("exit", exitInput(s, m, unitsToReduce(peak, m), peakLp)) as { feasible: boolean; steps?: { chain: string; amountIn: number }[] };
      fees += 0.5; bought.push("exit.teraan.eth");
      if (r.feasible && r.steps) {
        const u = r.steps.find((x) => x.chain === "unichain")?.amountIn ?? 0, h = r.steps.find((x) => x.chain === "hedera")?.amountIn ?? 0;
        const p2 = buildPlan("seller split", s, m, peak, peakLp, u, h);
        candidates = [...candidates, p2];
        if (p2.feasible && !(plan.feasible && plan.estCostUnits < p2.estCostUnits)) plan = p2;
      }
    }
    const pg = acceptPlan(await proposePlan({ candidates, mandate: m, peak }), s, m, peak, peakLp, plan, candidates);
    ai.push({ step: "plan", overridden: pg.overridden, note: pg.note });
    plan = pg.value;
  }
  return { mode: "teraan_ai", plan, feesHbar: fees, bought, ai };
}

// The fixed seller was picked on the dev split only (see `pick-fixed` below and docs/EVALUATION.md).
async function decideFixed(s: Snapshot, m: Mandate, seed: number, label = "stress-a"): Promise<Outcome> {
  const r = await seller(label, stressInput(s, m, seed)) as { peakTotal: number; scenarios: { lpUsdc: number }[] };
  const fixedPeakLp = Math.max(...r.scenarios.map((x) => x.lpUsdc));
  const plan = bestPlan(s, m, r.peakTotal, fixedPeakLp, publicUniCap(s, m, fixedPeakLp)).best;
  const price = Number(CATALOG.find((c) => c.name === `${label}.teraan.eth`)!.price.replace(" HBAR", ""));
  return { mode: "fixed_purchase", plan, feesHbar: price, bought: [`${label}.teraan.eth`] };
}

// Dev split only: score the fixed-purchase mode with each stress seller to justify the lock.
async function pickFixed() {
  const episodes = (JSON.parse(readFileSync("eval/episodes-v2.json", "utf8")) as Episode[]).filter((e) => e.split === "dev");
  const out: Record<string, Record<string, number>> = {};
  for (const label of ["stress-a", "stress-b"]) {
    const xs = [];
    for (const e of episodes) xs.push(score(e, snapshotOf(e), await decideFixed(snapshotOf(e), mandateOf(e), e.seed, label)));
    out[label] = {
      episodes: xs.length, violations: xs.filter((x) => x.violation).length, escalations: xs.filter((x) => x.escalated).length,
      oversoldUnits: round(xs.reduce((a, x) => a + x.oversold, 0)), missedRequiredScenario: xs.filter((x) => !x.coveredRequired).length,
      totalCostUnits: round(xs.reduce((a, x) => a + x.totalCostUnits, 0)),
    };
  }
  writeFileSync("eval/results/v2-pick-fixed-dev.json", JSON.stringify({ split: "dev", ranAt: new Date().toISOString(), commit: execSync("git rev-parse --short HEAD").toString().trim(), sellers: out }, null, 1) + "\n");
  console.log(JSON.stringify(out, null, 1));
}

function decideStandalone(s: Snapshot, m: Mandate): Outcome {
  const q1 = stressQuestion(s, m);
  return { mode: "standalone", plan: q1.planIfHi, feesHbar: 0, bought: [] };
}

// Score a plan against the realized price path.
function score(e: Episode, s: Snapshot, o: Outcome) {
  const steps = o.plan.feasible ? o.plan.steps : [];
  const uni = steps.find((x) => x.chain === "unichain"), hed = steps.find((x) => x.chain === "hedera");
  const f = uni && uni.action === "remove_lp_and_swap" ? uni.fraction : 0;
  const lp0 = { ...s.unichain.lp }, lp1 = { ...lp0, L: lp0.L * (1 - f) };
  const other0 = otherUsdc(s), other1 = other0 - (hed?.reduceUnits ?? 0);
  const peakOf = (lp: typeof lp0, other: number) => Math.max(...e.path.map((p) => other + lpUsdcExact(lp, p)));
  const peakNoAction = peakOf(lp0, other0), peakAfter = peakOf(lp1, other1);
  // Two references. "needed" is what the mandate's own stress test demands (exact LP math at each
  // shock), the bar every mode is asked to meet. "neededRealized" uses the replayed path, for context.
  const stressPeak = Math.max(...e.mandate.shocksPct.map((pct) => other0 + lpUsdcExact(lp0, s.unichain.lp.p * (1 + pct / 100))));
  const needed = Math.max(0, stressPeak - e.mandate.maxUnits);
  const neededRealized = Math.max(0, peakNoAction - e.mandate.maxUnits);
  const sold = steps.reduce((a, x) => a + x.reduceUnits, 0);
  const execCost = o.plan.feasible ? o.plan.estCostUnits : 0;
  return {
    mode: o.mode, violation: peakAfter > e.mandate.maxUnits + 0.01, escalated: !o.plan.feasible,
    sold: round(sold), needed: round(needed), neededRealized: round(neededRealized), underSold: round(Math.max(0, needed - sold)),
    coveredRequired: o.bought.length === 0 || o.bought.some((b) => CATALOG.find((c) => c.name === b)?.coverage.scenarios && e.mandate.requirePath ? b.startsWith("stress-b") : true), oversold: round(Math.max(0, sold - needed)),
    feesHbar: o.feesHbar, totalCostUnits: round(execCost + o.feesHbar * HBAR_IN_UNITS, 4),
    peakNoAction: round(peakNoAction), peakAfter: round(peakAfter), plan: o.plan.label, bought: o.bought, ai: o.ai,
  };
}

async function main() {
  if (process.argv[2] === "pick-fixed") return pickFixed();
  const version = process.argv[2] === "v3" ? "v3" : process.argv[2] === "v2" ? "v2" : "v1";
  const which = (process.argv[3] ?? "all") as "dev" | "test" | "all";
  const episodes = (JSON.parse(readFileSync(version === "v1" ? "eval/episodes.json" : `eval/episodes-${version}.json`, "utf8")) as Episode[]).filter((e) => which === "all" || e.split === which);
  const rows = [];
  for (const e of episodes) {
    const s = snapshotOf(e), m = mandateOf(e);
    const outs = [decideStandalone(s, m), await decideFixed(s, m, e.seed), await decideTeraan(s, m, e.seed)];
    if (version !== "v1") outs.push(await decideTeraanAi(s, m, e.seed));
    process.stderr.write(`${e.id} `);
    rows.push({ id: e.id, split: e.split, jump: e.jump, limit: e.mandate.maxUnits, results: outs.map((o) => score(e, s, o)) });
  }
  const modes = version !== "v1" ? ["standalone", "fixed_purchase", "teraan", "teraan_ai"] : ["standalone", "fixed_purchase", "teraan"];
  const summary: Record<string, Record<string, Record<string, number>>> = {};
  for (const split of ["dev", "test"]) {
    const rs = rows.filter((r) => r.split === split);
    if (!rs.length) continue;
    summary[split] = {};
    for (const m of modes) {
      const xs = rs.map((r) => r.results.find((x) => x.mode === m)!);
      summary[split][m] = {
        episodes: xs.length, violations: xs.filter((x) => x.violation).length, escalations: xs.filter((x) => x.escalated).length,
        oversoldUnits: round(xs.reduce((a, x) => a + x.oversold, 0)), undersoldUnits: round(xs.reduce((a, x) => a + x.underSold, 0)),
        answerMissedRequiredScenario: xs.filter((x) => !x.coveredRequired).length, totalCostUnits: round(xs.reduce((a, x) => a + x.totalCostUnits, 0)),
        feesHbar: round(xs.reduce((a, x) => a + x.feesHbar, 0)), purchases: xs.reduce((a, x) => a + x.bought.length, 0),
        aiOverrides: xs.reduce((a, x) => a + (x.ai?.filter((y) => y.overridden).length ?? 0), 0), skippedBuys: xs.filter((x) => x.bought.length === 0).length,
      };
    }
  }
  const commit = execSync("git rev-parse --short HEAD").toString().trim();
  const manifest = JSON.parse(readFileSync(version === "v1" ? "eval/test-manifest.json" : `eval/test-manifest-${version}.json`, "utf8"));
  const out = { version, split: which, commit, ranAt: new Date().toISOString(), label: version !== "v1" ? "real hourly ETH-USD paths (Coinbase), generated positions and mandates, quotes calibrated to testnet" : "synthetic replay calibrated to testnet quotes", testManifestSha256: manifest.sha256, hbarInUnits: HBAR_IN_UNITS, summary, episodes: rows };
  const tag = version === "v1" ? "" : `${version}-`;
  writeFileSync(`eval/results/${tag}${commit}-${which}.json`, JSON.stringify(out, null, 1) + "\n");
  writeFileSync(`eval/results/latest${version === "v1" ? "" : `-${version}`}.json`, JSON.stringify(out, null, 1) + "\n");
  console.log(JSON.stringify(summary, null, 1));
}
main().catch((e) => { console.error(e); process.exit(1); });
