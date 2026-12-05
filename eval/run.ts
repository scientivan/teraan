// Replays every episode under three policies and scores them.
//   standalone      no purchases; plans on the public upper bound (the safe public plan)
//   fixed_purchase  always buys stress-a, then plans on its answer
//   teraan          lib/agent/policy.ts decides whether to buy, what, and from whom
// Seller answers come from the real sealed seller code run in the same QuickJS sandbox.
// Usage: npx tsx eval/run.ts [dev|test|all]
import { execSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import "../scripts/env";
import { methodSource } from "../lib/harness/run";
import { runInSandbox } from "../lib/harness/sandbox";
import { bestPlan, buildPlan, exitInput, exitQuestion, lpUsdcExact, otherUsdc, round, stressInput, stressQuestion, unitsToReduce } from "../lib/agent/policy";
import { chooseSeller } from "../lib/agent/market";
import type { ResolvedListing } from "../lib/ens/read";
import type { Mandate, Plan, Snapshot } from "../lib/agent/types";
import type { Episode } from "./generate";

const HBAR_IN_UNITS = 1.6; // testnet SaucerSwap: 1 USDC buys about 0.625 HBAR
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

type Outcome = { mode: string; plan: Plan; feesHbar: number; bought: string[] };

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
  let plan = bestPlan(s, m, peak, peakLp).best;
  if (unitsToReduce(peak, m) > 0) {
    const q2 = exitQuestion(s, m, peak, peakLp);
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

async function decideFixed(s: Snapshot, m: Mandate, seed: number): Promise<Outcome> {
  const r = await seller("stress-a", stressInput(s, m, seed)) as { peakTotal: number; scenarios: { lpUsdc: number }[] };
  const plan = bestPlan(s, m, r.peakTotal, Math.max(...r.scenarios.map((x) => x.lpUsdc))).best;
  return { mode: "fixed_purchase", plan, feesHbar: 0.3, bought: ["stress-a.teraan.eth"] };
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
    peakNoAction: round(peakNoAction), peakAfter: round(peakAfter), plan: o.plan.label, bought: o.bought,
  };
}

async function main() {
  const which = (process.argv[2] ?? "all") as "dev" | "test" | "all";
  const episodes = (JSON.parse(readFileSync("eval/episodes.json", "utf8")) as Episode[]).filter((e) => which === "all" || e.split === which);
  const rows = [];
  for (const e of episodes) {
    const s = snapshotOf(e), m = mandateOf(e);
    const outs = [decideStandalone(s, m), await decideFixed(s, m, e.seed), await decideTeraan(s, m, e.seed)];
    rows.push({ id: e.id, split: e.split, jump: e.jump, limit: e.mandate.maxUnits, results: outs.map((o) => score(e, s, o)) });
  }
  const modes = ["standalone", "fixed_purchase", "teraan"];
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
      };
    }
  }
  const commit = execSync("git rev-parse --short HEAD").toString().trim();
  const manifest = JSON.parse(readFileSync("eval/test-manifest.json", "utf8"));
  const out = { commit, ranAt: new Date().toISOString(), label: "synthetic replay calibrated to testnet quotes", testManifestSha256: manifest.sha256, hbarInUnits: HBAR_IN_UNITS, summary, episodes: rows };
  writeFileSync(`eval/results/${commit}.json`, JSON.stringify(out, null, 1) + "\n");
  writeFileSync("eval/results/latest.json", JSON.stringify(out, null, 1) + "\n");
  console.log(JSON.stringify(summary, null, 1));
}
main().catch((e) => { console.error(e); process.exit(1); });
