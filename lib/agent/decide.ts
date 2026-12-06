// One decision: snapshot -> public plan -> (maybe) buy a stress test -> (maybe) buy an exit plan
// -> final plan waiting for approval. Every step is emitted as an event for the UI.
import { accountIdFor } from "../hedera/client";
import { randomUUID } from "node:crypto";
import type { Hex } from "viem";
import { paymentStatus, purchase } from "../buyer/purchase";
import { logDecision } from "../hedera/hcs";
import type { ResolvedListing } from "../ens/read";
import { chooseSeller, hbarOf, resolveMarket } from "./market";
import { placesOf, bestPlan, buildPlan, exitInput, exitQuestion, HBAR_IN_UNITS, publicUniCap, round, scopeSnapshot, stressInput, stressQuestion, unitsToReduce } from "./policy";
import { explain } from "./reasoner";
import { acceptBuy, acceptPlan, proposeBuy, proposePlan } from "./proposer";
import { takeSnapshot } from "./snapshot";
import type { AgentEvent, Budget, Decision, Mandate, OfferVerdict, Plan, Purchase, Question, Snapshot } from "./types";

export type DecideOptions = {
  mandate: Mandate;
  baseUrl?: string; // rewrite seller endpoints (local dev); production uses the ENS endpoint as-is
  emit?: (e: AgentEvent) => void;
  seed?: number;
  mode?: "ai" | "policy"; // ai: Gemini proposes, code gates. policy: deterministic only. Default AGENT_MODE or ai.
  // Whose portfolio to read: a connected wallet (Hedera EVM address, Unichain address, LP token id).
  // Default: the demo wallets from the environment.
  owner?: Owner;
  // Who pays for answers: the user's fee account (funded from their wallet). Default: the app's
  // testnet buyer account. Never the owner's trading account, whose key the server does not hold.
  payer?: { accountId: string; key: string; label: string };
};
export type Owner = { hederaEvm: Hex; uniWallet: Hex; tokenId: bigint };
export const demoOwner = (): Owner => ({ hederaEvm: env("BUYER_WALLET") as Hex, uniWallet: env("EVM_WALLET") as Hex, tokenId: demoTokenId() });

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
  const t0 = Date.now();
  const secondsLeft = () => (m.limits.decisionDeadlineSec ?? 180) - (Date.now() - t0) / 1000;
  const owner = opts.owner ?? demoOwner();
  const payer = opts.payer ?? { accountId: await accountIdFor(env("BUYER_WALLET")), key: env("BUYER_KEY"), label: "Teraan's testnet buyer account" };
  emit("budget", `Answers are paid from ${payer.label} (${payer.accountId})`);
  const snap = async () => scopeSnapshot(await takeSnapshot({ buyerEvm: owner.hederaEvm, uniWallet: owner.uniWallet, tokenId: owner.tokenId }), m);
  const raw: Snapshot = await takeSnapshot({ buyerEvm: owner.hederaEvm, uniWallet: owner.uniWallet, tokenId: owner.tokenId });
  let s = scopeSnapshot(raw, m);
  if (s !== raw) emit("snapshot", `Mandate counts ${placesOf(m).join(", ")} only; other USDC holdings are left out`);
  emit("snapshot", `Hedera ${s.hedera.usdc.toFixed(2)} USDC, Unichain wallet ${s.unichain.walletUsdc.toFixed(2)} USDC, LP ${s.unichain.lpUsdc.toFixed(2)} USDC at ${s.unichain.lp.p.toFixed(0)} USDC/WETH`, s);

  const q1 = stressQuestion(s, m);
  const planBefore = q1.planIfHi; // public plan that is safe under the public upper bound

  // Evaluation trigger: until ETH has moved enough from the confirmed baseline, do nothing and buy nothing.
  const trig = m.goal.trigger;
  if (trig && trig.ethMovePct > 0 && trig.baselineEthPrice) {
    const move = (s.unichain.lp.p / trig.baselineEthPrice - 1) * 100;
    if (Math.abs(move) < trig.ethMovePct) {
      const msg = `ETH moved ${move.toFixed(2)}% since the mandate was confirmed (${trig.baselineEthPrice.toFixed(0)} to ${s.unichain.lp.p.toFixed(0)} USDC/WETH), below the ${trig.ethMovePct}% trigger. Nothing to evaluate yet, nothing bought.`;
      emit("trigger", msg);
      const wait: Plan = { label: "wait for the trigger", steps: [], peakExposure: q1.bounds.hi, residualExposure: q1.bounds.hi, estCostUnits: 0, feasible: true, reason: msg };
      return { id, mandate: m, snapshot: s, planBefore, questions: [], offers: [], purchases: [], planAfter: wait, feesPaidHbar: 0, outcome: "hold", budget: { limitHbar: m.serviceBudget.perSessionHbar, reservedHbar: 0, paidHbar: 0, leftHbar: m.serviceBudget.perSessionHbar }, narrative: msg, reasonerAgreed: true, hcs, mode: "policy", aiSteps: [] };
    }
    emit("trigger", `ETH moved ${move.toFixed(2)}% since confirmation, at or above the ${trig.ethMovePct}% trigger, so the agent evaluates the cap`);
  }
  emit("public_plan", `Public data: exposure between ${q1.bounds.lo} and ${q1.bounds.hi} units. If low: ${q1.planIfLo.label}. If high: ${q1.planIfHi.label}.`, q1);

  const questions: Question[] = [q1];
  const offers: OfferVerdict[][] = [];
  const purchases: Purchase[] = [];
  let spent = 0;
  let reserved = 0; // payments signed but not yet settled or released
  const budget = (): Budget => ({ limitHbar: m.serviceBudget.perSessionHbar, reservedHbar: round(reserved, 2), paidHbar: round(spent, 2), leftHbar: round(m.serviceBudget.perSessionHbar - spent - reserved, 2) });
  const emitBudget = (msg: string) => emit("budget", msg, budget());
  let market: ResolvedListing[] = [];
  let peak = q1.bounds.hi;
  let peakLp = Math.max(0, peak - (s.hedera.usdc + s.unichain.walletUsdc));
  let stressKnown = false;
  let policyChoice: string | null = null;
  const mode = opts.mode ?? (process.env.AGENT_MODE === "policy" ? "policy" : "ai");
  const aiSteps: Decision["aiSteps"] = [];
  const gateNote = (step: string, g: { source: "ai" | "policy"; overridden: boolean; note: string }, model?: string) => {
    aiSteps.push({ step, source: g.source, overridden: g.overridden, note: g.note, model });
    emit("ai", g.note, { step, ...g, model });
  };
  // Who picks the listing for a question: the AI (gated) or the policy.
  const pick = async (q: Question, service: "stress_test" | "exit_plan", exclude: string[] = []) => {
    if (!market.length) market = await resolveMarket();
    const { chosen, verdicts } = chooseSeller(market, service, m, spent + reserved, exclude, secondsLeft());
    offers.push(verdicts);
    if (mode === "policy") return { listing: q.material ? chosen : null, verdicts, policyChosen: chosen };
    const prop = await proposeBuy({ question: q, mandate: m, offers: verdicts, spentHbar: spent });
    const g = acceptBuy(prop, verdicts, { material: q.material, chosen: chosen?.name ?? null });
    gateNote(`buy_${service}`, g, prop.model);
    return { listing: g.value ? market.find((l) => l.name === g.value) ?? null : null, verdicts, policyChosen: chosen };
  };

  const buy = async (listing: ResolvedListing, input: unknown): Promise<Purchase> => {
    if (opts.baseUrl) listing = { ...listing, endpoint: listing.endpoint.replace(/^https?:\/\/[^/]+/, opts.baseUrl) };
    const price = hbarOf(listing.price);
    reserved += price;
    emitBudget(`Reserved ${price} HBAR for ${listing.name} before signing the payment`);
    emit("purchase", `Paying ${listing.price} to ${listing.name} over x402 (settles only if proof checks pass)`);
    let r: Awaited<ReturnType<typeof purchase>>;
    try {
      r = await purchase({ listing, input, buyerAccountId: payer.accountId, buyerKey: payer.key, testDropFirstResponseMs: Number(process.env.TEST_DROP_FIRST_RESPONSE_MS) || undefined });
    } catch (e) {
      // Failed before the payment was sent (session, 402, payee mismatch): nothing can settle.
      reserved -= price;
      emitBudget(`Released ${price} HBAR, the purchase failed before payment`);
      r = { listing: listing.name, accepted: false, checks: [], refusedBy: "seller_gate", status: "refused" };
      emit("purchase", `${listing.name} failed before payment: ${String(e).slice(0, 160)}`);
    }
    const p: Purchase = {
      listing: listing.name, service: listing.service, priceHbar: hbarOf(listing.price), accepted: r.accepted, refusedBy: r.refusedBy,
      checks: r.checks, settlementTx: r.settlementTx, result: r.output?.result, explanation: r.output?.explanation,
    };
    if (r.status === "settled") { reserved -= price; spent += price; emitBudget(`Paid ${price} HBAR to ${listing.name}`); }
    else if (r.status === "refused") { reserved -= price; emitBudget(`Released ${price} HBAR, no fee moved`); }
    else {
      // Ambiguous: keep the reservation unless Hedera already shows the transfer.
      const st = r.paymentTxId ? await paymentStatus(r.paymentTxId).catch(() => "UNKNOWN") : "UNKNOWN";
      if (st === "SUCCESS") { reserved -= price; spent += price; }
      emitBudget(`Payment ${r.paymentTxId ?? ""} status ${st}; ${st === "SUCCESS" ? "counted as paid" : "kept reserved"}`);
    }
    p.status = r.status; p.paymentTxId = r.paymentTxId;
    const failed = r.checks.filter((c) => !c.ok).map((c) => c.id);
    const h = await log({ kind: r.accepted ? "purchase_accepted" : "purchase_rejected", decisionId: id, listing: listing.name, version: listing.version, reason: r.accepted ? "all checks passed" : `failed: ${failed.join(",")}`, digest: r.receipt?.responseSha256, txIds: r.settlementTx ? [r.settlementTx] : [] });
    p.hcsSeq = h?.sequence;
    emit("purchase", r.accepted ? `${listing.name} accepted, fee settled` : `${listing.name} refused (${failed.join(", ")}), no fee paid`, p);
    purchases.push(p);
    return p;
  };

  // ---- question 1: stress test ----
  emitBudget(`Budget for expertise ${m.serviceBudget.perSessionHbar} HBAR, nothing reserved yet`);
  emit("decide_buy", q1.material ? `Policy view: worth asking (${q1.why}). Question: ${q1.text}` : `Policy view: ${q1.why}. Public data is enough.`);
  const tried: string[] = [];
  for (let attempt = 0; attempt < 2 && !stressKnown; attempt++) {
    // First attempt: the AI decides (gated). A retry after a refused seller follows the policy.
    const r = attempt === 0 ? await pick(q1, "stress_test") : await (async () => { const c = chooseSeller(market, "stress_test", m, spent + reserved, tried, secondsLeft()); offers.push(c.verdicts); return { listing: c.chosen, verdicts: c.verdicts, policyChosen: c.chosen }; })();
    if (!r.listing) { emit("market", attempt === 0 ? "No stress test bought" : "No other eligible stress-test offer", r.verdicts); break; }
    emit("market", `Chose ${r.listing.name} (${r.listing.price})`, r.verdicts);
    policyChoice ??= r.listing.name;
    tried.push(r.listing.name);
    const p = await buy(r.listing, stressInput(s, m, opts.seed ?? 7));
    if (p.accepted) {
      const res = p.result as StressResult;
      peak = res.peakTotal;
      peakLp = Math.max(...res.scenarios.map((x) => x.lpUsdc));
      stressKnown = true;
    }
  }
  if (!stressKnown) emit("fallback", `No verified stress test. Using the conservative public bound of ${round(peak)} units.`);

  // The wallet plans inside the Uniswap sizes it was quoted, until a verified exit plan says more.
  const uniCap = publicUniCap(s, m, peakLp);
  let plan: Plan = bestPlan(s, m, peak, peakLp, uniCap).best;
  emit("plan", `Plan before any exit plan: ${plan.label} (est. cost ${plan.estCostUnits} units)`, plan);

  // ---- question 2: exit plan, only when there is something to reduce ----
  if (unitsToReduce(peak, m) > 0) {
    if (!market.length) market = await resolveMarket();
    const exitPrices = market.filter((l) => l.service === "exit_plan" && l.status === "active").map((l) => hbarOf(l.price));
    const q2 = exitQuestion(s, m, peak, peakLp, (exitPrices.length ? Math.min(...exitPrices) : 0) * HBAR_IN_UNITS);
    questions.push(q2);
    emit("decide_buy", q2.material ? `Policy view: worth asking (${q2.why}). Question: ${q2.text}` : `Policy view: no exit-plan purchase needed (${q2.why}).`);
    {
      const { listing: chosen, verdicts } = await pick(q2, "exit_plan");
      emit("market", chosen ? `Chose ${chosen.name} (${chosen.price})` : "No exit plan bought", verdicts);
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

  if (mode === "ai" && unitsToReduce(peak, m) > 0) {
    const { best, candidates } = bestPlan(s, m, peak, peakLp, uniCap);
    if (plan.label.startsWith("seller split")) candidates.push(plan);
    const policyBest = plan.feasible && plan.estCostUnits <= best.estCostUnits ? plan : best;
    const prop = await proposePlan({ candidates, mandate: m, peak });
    const g = acceptPlan(prop, s, m, peak, peakLp, policyBest, candidates);
    gateNote("plan", g, prop.model);
    plan = g.value;
  }

  // Quotes age while sellers work. If the snapshot is past half its allowed age, read both chains
  // again and size the plan on fresh quotes (the stress answer about the LP still applies).
  const ageSec = (Date.now() - Date.parse(s.takenAt)) / 1000;
  if (plan.steps.length && ageSec > m.limits.quoteMaxAgeSec / 2) {
    emit("snapshot", `Quotes are ${ageSec.toFixed(0)} s old (limit ${m.limits.quoteMaxAgeSec} s), refreshing before sizing the plan`);
    s = await snap();
    const u = plan.steps.find((x) => x.chain === "unichain")?.reduceUnits ?? 0, h = plan.steps.find((x) => x.chain === "hedera")?.reduceUnits ?? 0;
    const again = buildPlan(plan.label, s, m, peak, peakLp, u, h);
    plan = again.feasible ? again : bestPlan(s, m, peak, peakLp, uniCap).best;
    emit("plan", `Re-sized on fresh quotes: ${plan.label} (est. cost ${plan.estCostUnits} units)`, plan);
  }

  let outcome: Decision["outcome"] = !plan.feasible ? "escalate" : plan.steps.length ? "act" : "hold";
  // The user asked to be told only: report the plan, never offer it for execution.
  if (outcome === "act" && m.goal.onBreach === "notify") { outcome = "notify"; emit("plan", "Mandate says notify only, so the plan is reported and not offered for execution"); }
  emit("plan", `Final plan: ${plan.label} (peak ${plan.peakExposure}, after ${plan.residualExposure}, est. cost ${plan.estCostUnits} units)`, plan);

  const summary = {
    limit: m.goal.maxUnits, publicBounds: q1.bounds, planBefore: planBefore.label,
    aiDecisions: aiSteps.map((a) => `${a.step}: ${a.note}`),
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
    feesPaidHbar: round(spent, 2), outcome, budget: budget(), narrative: why.narrative, reasonerAgreed: why.agreed, hcs, mode, aiSteps,
  };
}
