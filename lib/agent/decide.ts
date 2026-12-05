// One decision: snapshot -> public plan -> (maybe) buy a stress test -> (maybe) buy an exit plan
// -> final plan waiting for approval. Every step is emitted as an event for the UI.
import { randomUUID } from "node:crypto";
import type { Hex } from "viem";
import { purchase } from "../buyer/purchase";
import { logDecision } from "../hedera/hcs";
import type { ResolvedListing } from "../ens/read";
import { chooseSeller, hbarOf, resolveMarket } from "./market";
import { bestPlan, buildPlan, exitInput, exitQuestion, round, stressInput, stressQuestion, unitsToReduce } from "./policy";
import { explain } from "./reasoner";
import { takeSnapshot } from "./snapshot";
import type { AgentEvent, Decision, Mandate, OfferVerdict, Plan, Purchase, Question, Snapshot } from "./types";

export type DecideOptions = {
  mandate: Mandate;
  baseUrl?: string; // rewrite seller endpoints (local dev); production uses the ENS endpoint as-is
  emit?: (e: AgentEvent) => void;
  seed?: number;
};

type StressResult = { peakTotal: number; unitsToReduce: number; scenarios: { lpUsdc: number; total: number }[] };
type ExitResult = { feasible: boolean; steps?: { chain: string; amountIn: number }[] };

function env(name: string) {
  const v = process.env[name];
  if (!v) throw new Error(`Missing ${name}`);
  return v;
}
export const demoTokenId = () => BigInt(process.env.UNI_LP_TOKEN_ID || "418394");

export async function decide(opts: DecideOptions): Promise<Decision> {
  const m = opts.mandate;
  const emit = (phase: string, message: string, data?: unknown) => opts.emit?.({ at: new Date().toISOString(), phase, message, data });
  const id = `dec-${Date.now().toString(36)}-${randomUUID().slice(0, 4)}`;
  const hcs: Decision["hcs"] = [];
  const log = async (entry: Parameters<typeof logDecision>[0]) => {
    const r = await logDecision(entry).catch(() => null);
    if (r) { hcs.push({ kind: entry.kind, seq: r.sequence }); emit("hcs", `HCS ${entry.kind} seq ${r.sequence}`, r); }
    return r;
  };

  emit("snapshot", "Reading balances, LP position, and quotes on Hedera and Unichain");
  const s: Snapshot = await takeSnapshot({ buyerEvm: env("BUYER_WALLET") as Hex, uniWallet: env("EVM_WALLET") as Hex, tokenId: demoTokenId() });
  emit("snapshot", `Hedera ${s.hedera.usdc.toFixed(2)} USDC, Unichain wallet ${s.unichain.walletUsdc.toFixed(2)} USDC, LP ${s.unichain.lpUsdc.toFixed(2)} USDC at ${s.unichain.lp.p.toFixed(0)} USDC/WETH`, s);

  const q1 = stressQuestion(s, m);
  const planBefore = q1.planIfHi; // public plan that is safe under the public upper bound
  emit("public_plan", `Public data: exposure between ${q1.bounds.lo} and ${q1.bounds.hi} units. If low: ${q1.planIfLo.label}. If high: ${q1.planIfHi.label}.`, q1);

  const questions: Question[] = [q1];
  const offers: OfferVerdict[][] = [];
  const purchases: Purchase[] = [];
  let spent = 0;
  let market: ResolvedListing[] = [];
  let peak = q1.bounds.hi;
  let peakLp = Math.max(0, peak - (s.hedera.usdc + s.unichain.walletUsdc));
  let stressKnown = false;
  let policyChoice: string | null = null;

  const buy = async (listing: ResolvedListing, input: unknown): Promise<Purchase> => {
    if (opts.baseUrl) listing = { ...listing, endpoint: listing.endpoint.replace(/^https?:\/\/[^/]+/, opts.baseUrl) };
    emit("purchase", `Paying ${listing.price} to ${listing.name} over x402 (settles only if proof checks pass)`);
    const r = await purchase({ listing, input, buyerAccountId: s.hedera.account, buyerKey: env("BUYER_KEY") });
    const p: Purchase = {
      listing: listing.name, service: listing.service, priceHbar: hbarOf(listing.price), accepted: r.accepted, refusedBy: r.refusedBy,
      checks: r.checks, settlementTx: r.settlementTx, result: r.output?.result, explanation: r.output?.explanation,
    };
    if (r.accepted) spent += p.priceHbar;
    const failed = r.checks.filter((c) => !c.ok).map((c) => c.id);
    const h = await log({ kind: r.accepted ? "purchase_accepted" : "purchase_rejected", decisionId: id, listing: listing.name, version: listing.version, reason: r.accepted ? "all checks passed" : `failed: ${failed.join(",")}`, digest: r.receipt?.responseSha256, txIds: r.settlementTx ? [r.settlementTx] : [] });
    p.hcsSeq = h?.sequence;
    emit("purchase", r.accepted ? `${listing.name} accepted, fee settled` : `${listing.name} refused (${failed.join(", ")}), no fee paid`, p);
    purchases.push(p);
    return p;
  };

  // ---- question 1: stress test ----
  if (!q1.material) {
    emit("decide_buy", `No purchase: ${q1.why}. Public data is enough.`);
  } else {
    emit("decide_buy", `Worth asking: ${q1.why}. Question: ${q1.text}`);
    market = await resolveMarket();
    const tried: string[] = [];
    for (let attempt = 0; attempt < 2 && !stressKnown; attempt++) {
      const { chosen, verdicts } = chooseSeller(market, "stress_test", m, spent, tried);
      offers.push(verdicts);
      emit("market", chosen ? `Chose ${chosen.name} (${chosen.price})` : "No eligible stress-test offer", verdicts);
      if (!chosen) break;
      policyChoice ??= chosen.name;
      tried.push(chosen.name);
      const p = await buy(chosen, stressInput(s, m, opts.seed ?? 7));
      if (p.accepted) {
        const res = p.result as StressResult;
        peak = res.peakTotal;
        peakLp = Math.max(...res.scenarios.map((x) => x.lpUsdc));
        stressKnown = true;
      }
    }
    if (!stressKnown) emit("fallback", `No verified stress test. Using the conservative public bound of ${round(peak)} units.`);
  }

  let plan: Plan = bestPlan(s, m, peak, peakLp).best;

  // ---- question 2: exit plan, only when there is something to reduce ----
  if (unitsToReduce(peak, m) > 0) {
    const q2 = exitQuestion(s, m, peak, peakLp);
    questions.push(q2);
    if (!q2.material) {
      emit("decide_buy", `No exit-plan purchase: ${q2.why}.`);
    } else {
      emit("decide_buy", `Worth asking: ${q2.why}. Question: ${q2.text}`);
      if (!market.length) market = await resolveMarket();
      const { chosen, verdicts } = chooseSeller(market, "exit_plan", m, spent);
      offers.push(verdicts);
      emit("market", chosen ? `Chose ${chosen.name} (${chosen.price})` : "No eligible exit-plan offer", verdicts);
      if (chosen) {
        policyChoice ??= chosen.name;
        const p = await buy(chosen, exitInput(s, m, unitsToReduce(peak, m), peakLp));
        const res = p.result as ExitResult | undefined;
        if (p.accepted && res?.feasible && res.steps) {
          const uni = res.steps.find((x) => x.chain === "unichain")?.amountIn ?? 0;
          const hed = res.steps.find((x) => x.chain === "hedera")?.amountIn ?? 0;
          const fromSeller = buildPlan(`seller split ${uni} uniswap + ${hed} hedera`, s, m, peak, peakLp, uni, hed);
          // Use the seller's split only if the wallet's own checks accept it and it is not more
          // expensive than the wallet's own best plan. Otherwise record that it added nothing.
          if (!fromSeller.feasible) emit("fallback", `Seller split rejected by wallet checks: ${fromSeller.reason}`);
          else if (plan.feasible && plan.estCostUnits < fromSeller.estCostUnits - 1e-9) emit("fallback", `Seller split costs ${fromSeller.estCostUnits} > wallet plan ${plan.estCostUnits}; keeping wallet plan (purchase added no usable information)`);
          else plan = fromSeller;
        }
      }
    }
  }

  const outcome: Decision["outcome"] = !plan.feasible ? "escalate" : plan.steps.length ? "act" : "hold";
  emit("plan", `Final plan: ${plan.label} (peak ${plan.peakExposure}, after ${plan.residualExposure}, est. cost ${plan.estCostUnits} units)`, plan);

  const summary = {
    limit: m.goal.maxUnits, publicBounds: q1.bounds, planBefore: planBefore.label,
    questions: questions.map((q) => ({ kind: q.kind, material: q.material, why: q.why, bought: purchases.some((p) => p.service === (q.kind === "stress_test" ? "stress_test" : "exit_plan")) })),
    purchases: purchases.map((p) => ({ listing: p.listing, accepted: p.accepted, priceHbar: p.priceHbar, failed: p.checks.filter((c) => !c.ok).map((c) => c.id) })),
    planAfter: { label: plan.label, peak: plan.peakExposure, residual: plan.residualExposure, steps: plan.steps.map((x) => `${x.chain} ${x.reduceUnits} units`) },
  };
  const why = await explain(summary, policyChoice);
  if (!why.agreed) emit("reasoner", `Reasoner preferred a different seller; policy decision kept (${policyChoice})`);
  emit("reasoner", why.narrative);

  await log({ kind: "plan", decisionId: id, reason: `${outcome}: ${plan.label}`, digest: undefined, txIds: [] , peak: plan.peakExposure, residual: plan.residualExposure, feesHbar: round(spent, 2) });

  return {
    id, mandate: m, snapshot: s, planBefore, questions, offers, purchases, planAfter: plan,
    feesPaidHbar: round(spent, 2), outcome, narrative: why.narrative, reasonerAgreed: why.agreed, hcs,
  };
}
