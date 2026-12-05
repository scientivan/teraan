// The AI half of the agent. Gemini proposes; code checks. This follows the product design:
// "the AI proposes the information need, candidate plans, and reasons; wallet code recomputes
// what can be checked and enforces the mandate."
//
// - proposeBuy: should we pay for an answer to this question, and from which listing?
//   Gemini sees the public bounds, the plans each bound would lead to, and the eligible offers.
// - proposePlan: which of the wallet's checked candidate plans to take, or a custom split.
// - acceptBuy / acceptPlan: the code gate. A proposal that breaks the mandate (unknown or ineligible
//   listing, infeasible or limit-breaking plan) is overridden by the deterministic policy, and the
//   disagreement is returned so the UI and HCS log can show it.
import { generateWithFallback } from "../llm/gemini";
import { buildPlan, round } from "./policy";
import type { Mandate, OfferVerdict, Plan, Question, Snapshot } from "./types";

export type BuyProposal = { buy: boolean; listing: string | null; reason: string; model: string; failed?: string };
export type PlanProposal = { label: string; uniswapUnits: number; hederaUnits: number; reason: string; model: string; failed?: string };
export type Gate<T> = { value: T; source: "ai" | "policy"; overridden: boolean; note: string };

function parseJson<T>(text: string): T | null {
  try { return JSON.parse(text.replace(/^```(json)?|```$/gm, "").trim()) as T; } catch { return null; }
}
const planBrief = (p: Plan) => ({ label: p.label, feasible: p.feasible, sellUnits: round(p.steps.reduce((a, s) => a + s.reduceUnits, 0)), estCostUnits: p.estCostUnits, peakAfter: p.residualExposure, why: p.reason });

export async function proposeBuy(ctx: { question: Question; mandate: Mandate; offers: OfferVerdict[]; spentHbar: number }): Promise<BuyProposal> {
  const { question: q, mandate: m } = ctx;
  const prompt = `You are a treasury agent deciding whether to pay for expert information before acting.
Mandate: keep USDC exposure at or below ${m.goal.maxUnits} units over ${m.goal.horizonHours} h under ETH shocks ${m.goal.stressShocksPct.join("/")}%. Required scenarios: ${m.goal.requiredScenarios.join(", ")}. Sell at most ${m.limits.maxSellUnits} units. Size tolerance ${m.limits.sizeToleranceUnits} units. Budget ${m.serviceBudget.perCallHbar} HBAR per answer, ${m.serviceBudget.perSessionHbar} HBAR per session, ${ctx.spentHbar} already spent.
Open question: ${q.text}
Unknown: ${q.unknown}. From public data it lies between ${q.bounds.lo} and ${q.bounds.hi} (${q.bounds.source}).
If it is at the low end, the wallet's best plan is: ${JSON.stringify(planBrief(q.planIfLo))}
If it is at the high end, the wallet's best plan is: ${JSON.stringify(planBrief(q.planIfHi))}
Offers on the ENS market (eligible ones passed the mandate checks): ${JSON.stringify(ctx.offers.map((o) => ({ name: o.name, priceHbar: o.priceHbar, eligible: o.ok, note: o.reason })))}
Pay only if the answer could change what the wallet does by more than the tolerance and the fee is worth it. Without buying, the wallet must act on the high-end plan to stay safe.
Reply as JSON: {"buy": boolean, "listing": string or null, "reason": string (one sentence)}`;
  try {
    const r = await generateWithFallback(prompt, { json: true });
    const j = parseJson<{ buy: boolean; listing: string | null; reason: string }>(r.text);
    if (!j || typeof j.buy !== "boolean") return { buy: false, listing: null, reason: "", model: r.modelVersion, failed: "unparseable reply" };
    return { buy: j.buy, listing: j.listing ?? null, reason: String(j.reason ?? "").slice(0, 300), model: r.modelVersion };
  } catch (e) {
    return { buy: false, listing: null, reason: "", model: "none", failed: String(e).slice(0, 120) };
  }
}

// Gate: the AI may decline to buy (the wallet then plans on the safe high-end bound) or buy any
// eligible offer within budget. It may not buy an ineligible or unknown listing.
export function acceptBuy(p: BuyProposal, offers: OfferVerdict[], policy: { material: boolean; chosen: string | null }): Gate<string | null> {
  if (p.failed) return { value: policy.material ? policy.chosen : null, source: "policy", overridden: true, note: `AI unavailable (${p.failed}); policy decided` };
  if (!p.buy) return { value: null, source: "ai", overridden: false, note: `AI declined to buy: ${p.reason}${policy.material ? " (policy would have bought; the wallet falls back to the safe public bound)" : ""}` };
  const offer = offers.find((o) => o.name === p.listing);
  if (!offer || !offer.ok) {
    return { value: policy.material ? policy.chosen : null, source: "policy", overridden: true, note: `AI picked ${p.listing ?? "nothing"}, which ${offer ? `is not eligible (${offer.reason})` : "is not on the market"}; policy choice used` };
  }
  return { value: offer.name, source: "ai", overridden: false, note: `AI chose ${offer.name}: ${p.reason}${policy.chosen && policy.chosen !== offer.name ? ` (policy would have chosen ${policy.chosen})` : ""}${!policy.material ? " (policy would not have bought)" : ""}` };
}

export async function proposePlan(ctx: { candidates: Plan[]; mandate: Mandate; peak: number }): Promise<PlanProposal> {
  const feasible = ctx.candidates.filter((c) => c.feasible).sort((a, b) => a.estCostUnits - b.estCostUnits).slice(0, 6);
  const named = ctx.candidates.filter((c) => c.label === "hedera only" || c.label === "uniswap only" || c.label === "hold");
  const shown = [...new Map([...feasible, ...named].map((c) => [c.label, c])).values()];
  const prompt = `You are a treasury agent choosing how to cut USDC exposure. Peak exposure is ${round(ctx.peak)} units against a limit of ${ctx.mandate.goal.maxUnits}. Sell at most ${ctx.mandate.limits.maxSellUnits} units, slippage at most ${ctx.mandate.limits.maxSlippageBps} bps.
Candidate plans computed by the wallet from live quotes: ${JSON.stringify(shown.map(planBrief))}
Pick one candidate, or propose your own split. Prefer lower total cost, then fewer transactions; never exceed the limit.
Reply as JSON: {"label": string, "uniswapUnits": number, "hederaUnits": number, "reason": string (one sentence)}`;
  try {
    const r = await generateWithFallback(prompt, { json: true });
    const j = parseJson<{ label: string; uniswapUnits: number; hederaUnits: number; reason: string }>(r.text);
    if (!j) return { label: "", uniswapUnits: 0, hederaUnits: 0, reason: "", model: r.modelVersion, failed: "unparseable reply" };
    return { label: String(j.label ?? ""), uniswapUnits: Number(j.uniswapUnits) || 0, hederaUnits: Number(j.hederaUnits) || 0, reason: String(j.reason ?? "").slice(0, 300), model: r.modelVersion };
  } catch (e) {
    return { label: "", uniswapUnits: 0, hederaUnits: 0, reason: "", model: "none", failed: String(e).slice(0, 120) };
  }
}

// Gate: rebuild the AI's plan with wallet code. It must be feasible and end at or under the limit.
export function acceptPlan(p: PlanProposal, s: Snapshot, m: Mandate, peak: number, peakLp: number, policyBest: Plan, candidates: Plan[] = []): Gate<Plan> {
  if (p.failed) return { value: policyBest, source: "policy", overridden: true, note: `AI unavailable (${p.failed}); policy plan used` };
  if (!policyBest.feasible) return { value: policyBest, source: "policy", overridden: true, note: "No candidate meets the mandate; escalating to the user" };
  // A named candidate is taken as the wallet computed it; anything else is rebuilt from the AI's numbers.
  const plan = candidates.find((c) => c.label === p.label) ?? buildPlan(p.label || `AI split ${round(p.uniswapUnits)} uniswap + ${round(p.hederaUnits)} hedera`, s, m, peak, peakLp, Math.max(0, p.uniswapUnits), Math.max(0, p.hederaUnits));
  if (!plan.feasible) return { value: policyBest, source: "policy", overridden: true, note: `AI plan "${plan.label}" rejected by wallet checks (${plan.reason}); policy plan used` };
  if (plan.residualExposure > m.goal.maxUnits + m.limits.sizeToleranceUnits) return { value: policyBest, source: "policy", overridden: true, note: `AI plan "${plan.label}" leaves ${plan.residualExposure} units, above the limit; policy plan used` };
  return { value: plan, source: "ai", overridden: false, note: `AI chose "${plan.label}": ${p.reason}${plan.estCostUnits > policyBest.estCostUnits + 1e-9 ? ` (costs ${plan.estCostUnits} vs policy ${policyBest.estCostUnits})` : ""}` };
}
