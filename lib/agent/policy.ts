// Deterministic buy-and-plan policy. Pure functions only: the live agent and the eval replay both
// call these, so results are reproducible. Gemini never overrides what this file decides.
//
// Public method (what the wallet can compute for free): current exposure plus a LINEAR estimate
// of how the LP's USDC changes with the ETH price. Sellers use exact Uniswap v3 math (stress-a)
// or price-path replay (stress-b). That method difference, not hidden data, is the reason to buy.
import type { Ladder, Mandate, Plan, Question, Snapshot, Step } from "./types";

// Network cost per leg in units (testnet USDC), measured on real receipts on 6 Dec 2026:
//  - Unichain remove-liquidity + swap: 2 txs, about 318,600 gas at 0.0015 gwei plus L1 data fee
//    = 0.015 units.
//  - SaucerSwap USDC -> HBAR through the Hashio relay: 910,915 gas used (HTS precompile transfers),
//    limit from the relay estimate + 20%, charged 1.448 HBAR (tx 0.0.7314364-1796519902-555832273)
//    = 2.32 units at 1.6 units per HBAR. Before the estimate-based limit it was about 1.67 to
//    1.9 HBAR, because Hedera bills at least 80% of the limit.
export const GAS_UNITS = { unichain: 0.015, hedera: 2.32 };
export const HBAR_IN_UNITS = 1.6; // testnet SaucerSwap: 1 USDC buys about 0.625 HBAR

// ---------- exposure ----------
export function lpUsdcExact(lp: Snapshot["unichain"]["lp"], price: number) {
  const s = Math.sqrt(price), sa = Math.sqrt(lp.pa), sb = Math.sqrt(lp.pb);
  if (price <= lp.pa) return 0;
  if (price >= lp.pb) return lp.L * (sb - sa);
  return lp.L * (s - sa);
}
// Scope "hedera": only the Hedera balance counts toward the cap, so the Unichain wallet and the
// LP are left out of every estimate and plan.
export const placesOf = (m: Mandate) => m.goal.places ?? (m.goal.scope === "hedera" ? ["hedera"] : ["hedera", "uni_wallet", "uni_lp"]);
export function scopeSnapshot(s: Snapshot, m: Mandate): Snapshot {
  const p = placesOf(m);
  if (p.length === 3) return s;
  const lpOut = !p.includes("uni_lp");
  return {
    ...s,
    hedera: { ...s.hedera, usdc: p.includes("hedera") ? s.hedera.usdc : 0 },
    unichain: { ...s.unichain, walletUsdc: p.includes("uni_wallet") ? s.unichain.walletUsdc : 0, ...(lpOut ? { lpUsdc: 0, lpEth: 0, lp: { ...s.unichain.lp, L: 0 } } : {}) },
  };
}
export const otherUsdc = (s: Snapshot) => s.hedera.usdc + s.unichain.walletUsdc;
export const exposureNow = (s: Snapshot) => otherUsdc(s) + s.unichain.lpUsdc;

// Linear (tangent) estimate at the largest upward shock. It ignores the range cap, so it is an
// upper bound; "price unchanged" is the lower bound. The truth lies somewhere in between.
export function publicExposureBounds(s: Snapshot, m: Mandate) {
  const { L, p } = s.unichain.lp;
  const inRange = p > s.unichain.lp.pa && p < s.unichain.lp.pb;
  const dUsdcDp = inRange ? L / (2 * Math.sqrt(p)) : 0;
  const maxUp = Math.max(0, ...m.goal.stressShocksPct) / 100;
  const lo = exposureNow(s);
  const hi = lo + dUsdcDp * p * maxUp;
  return { lo, hi, source: `current balances + linear LP sensitivity ${dUsdcDp.toFixed(4)} USDC per 1 USDC/WETH at +${maxUp * 100}%` };
}
export const unitsToReduce = (peak: number, m: Mandate) => Math.max(0, peak - m.goal.maxUnits);

// ---------- costs from quote ladders ----------
function interp(ladder: Ladder, x: number): number | null {
  if (x <= 0) return 0;
  const pts = [...ladder].sort((a, b) => a.in - b.in);
  if (!pts.length) return null;
  if (x <= pts[0].in) return (pts[0].out * x) / pts[0].in;
  for (let i = 1; i < pts.length; i++) if (x <= pts[i].in) {
    const a = pts[i - 1], b = pts[i], t = (x - a.in) / (b.in - a.in);
    return a.out + t * (b.out - a.out);
  }
  return null; // beyond quoted depth
}
export function slippage(ladder: Ladder, x: number) {
  const out = interp(ladder, x);
  if (out === null) return null;
  const ref = [...ladder].sort((a, b) => a.in - b.in)[0];
  const refOut = (ref.out / ref.in) * x;
  const bps = x > 0 ? (1 - out / refOut) * 10000 : 0;
  return { out, bps, costUnits: x * Math.max(0, 1 - out / refOut) };
}

// ---------- plans ----------
// Uniswap reduction u (exposure units at the peak) needs removing fraction u/peakLp of the LP and
// swapping the USDC that comes out now (fraction * lpUsdc). Hedera reduction h swaps h USDC to HBAR.
export function buildPlan(label: string, s: Snapshot, m: Mandate, peak: number, peakLp: number, uniUnits: number, hederaUnits: number): Plan {
  const steps: Step[] = [];
  let cost = 0, feasible = true;
  const reasons: string[] = [];
  const maxBps = m.limits.maxSlippageBps;
  if (uniUnits > 0) {
    const fraction = peakLp > 0 ? Math.min(1, uniUnits / peakLp) : 1;
    const swapUsdc = fraction * s.unichain.lpUsdc;
    const q = slippage(s.unichain.usdcToWeth, swapUsdc);
    if (uniUnits > peakLp + 1e-9) { feasible = false; reasons.push("Uniswap part exceeds the LP's USDC at the peak"); }
    if (!q) { feasible = false; reasons.push(`no Uniswap quote for ${swapUsdc.toFixed(2)} USDC`); }
    else if (q.bps > maxBps) { feasible = false; reasons.push(`Uniswap slippage ${q.bps.toFixed(0)} bps > ${maxBps}`); }
    if (!m.limits.allowedActions.includes("uni_decrease_lp") || !m.limits.allowedActions.includes("uni_swap")) { feasible = false; reasons.push("Uniswap actions not allowed by mandate"); }
    cost += (q?.costUnits ?? 0) + GAS_UNITS.unichain;
    steps.push({ chain: "unichain", action: "remove_lp_and_swap", reduceUnits: round(uniUnits), fraction: round(fraction, 4), swapUsdc: round(swapUsdc), minOutWeth: q ? q.out * (1 - maxBps / 10000) : 0 });
  }
  if (hederaUnits > 0) {
    const q = slippage(s.hedera.usdcToHbar, hederaUnits);
    if (hederaUnits > s.hedera.usdc + 1e-9) { feasible = false; reasons.push(`Hedera part ${hederaUnits.toFixed(2)} > balance ${s.hedera.usdc.toFixed(2)} USDC`); }
    if (!q) { feasible = false; reasons.push(`no SaucerSwap quote for ${hederaUnits.toFixed(2)} USDC`); }
    else if (q.bps > maxBps) { feasible = false; reasons.push(`SaucerSwap slippage ${q.bps.toFixed(0)} bps > ${maxBps}`); }
    if (!m.limits.allowedActions.includes("saucer_swap")) { feasible = false; reasons.push("SaucerSwap not allowed by mandate"); }
    cost += (q?.costUnits ?? 0) + GAS_UNITS.hedera;
    steps.push({ chain: "hedera", action: "swap_usdc_hbar", reduceUnits: round(hederaUnits), amountUsdc: round(hederaUnits), minOutHbar: q ? q.out * (1 - maxBps / 10000) : 0 });
  }
  const sold = uniUnits + hederaUnits;
  if (sold > m.limits.maxSellUnits + 1e-9) { feasible = false; reasons.push(`sells ${sold.toFixed(2)} > mandate max ${m.limits.maxSellUnits}`); }
  const residual = peak - sold;
  if (residual > m.goal.maxUnits + 1e-6) { feasible = false; reasons.push(`peak ${residual.toFixed(2)} still above limit ${m.goal.maxUnits}`); }
  return { label, steps, peakExposure: round(peak), residualExposure: round(residual), estCostUnits: round(cost, 4), feasible, reason: reasons.join("; ") || undefined };
}

// Public Uniswap capacity: the largest QUOTED size that passes the slippage limit, scaled to
// exposure units at the peak. The wallet's own (public) planner trusts only sizes it was quoted,
// the same way it uses a linear LP estimate instead of exact math. Sizes between and beyond the
// quotes are what an exit-plan seller works out with its own method. Without a purchase the
// wallet stays inside this cap, so it may route more through Hedera than it needs to.
export function publicUniCap(s: Snapshot, m: Mandate, peakLp: number) {
  const passing = s.unichain.usdcToWeth.filter((q) => (slippage(s.unichain.usdcToWeth, q.in)?.bps ?? 1e9) <= m.limits.maxSlippageBps).map((q) => q.in);
  const scale = s.unichain.lpUsdc > 0 ? peakLp / s.unichain.lpUsdc : 1;
  return Math.min(peakLp, (passing.length ? Math.max(...passing) : 0) * scale);
}

// Candidates: hold, Hedera only, Uniswap only, and splits on a 1-unit grid. Pick the cheapest
// feasible; ties go to fewer units sold, then fewer transactions. uniCap limits the Uniswap part
// to what the wallet knows (publicUniCap) unless a verified exit plan said more.
export function bestPlan(s: Snapshot, m: Mandate, peak: number, peakLp: number, uniCap = Infinity): { best: Plan; candidates: Plan[] } {
  const R = unitsToReduce(peak, m);
  const candidates: Plan[] = [];
  if (R <= 0) {
    const hold = buildPlan("hold", s, m, peak, peakLp, 0, 0);
    return { best: hold, candidates: [hold] };
  }
  candidates.push(buildPlan("hedera only", s, m, peak, peakLp, 0, R));
  candidates.push(buildPlan("uniswap only", s, m, peak, peakLp, R, 0));
  for (let h = 1; h < R; h += 1) candidates.push(buildPlan(`split ${round(R - h)} uniswap + ${h} hedera`, s, m, peak, peakLp, R - h, h));
  if (uniCap < Infinity && uniCap < R) {
    const u = Math.max(0, uniCap);
    candidates.push(buildPlan(`split ${round(u)} uniswap + ${round(R - u)} hedera`, s, m, peak, peakLp, u, R - u));
    for (const c of candidates) {
      const uni = c.steps.find((x) => x.chain === "unichain")?.reduceUnits ?? 0;
      if (uni > uniCap + 0.01 && c.feasible) { c.feasible = false; c.reason = `Uniswap part ${uni.toFixed(2)} is beyond the largest quoted size that passes slippage (${uniCap.toFixed(2)} units)`; }
    }
  }
  const ok = candidates.filter((c) => c.feasible).sort((a, b) => a.estCostUnits - b.estCostUnits || a.steps.length - b.steps.length);
  if (ok.length) return { best: ok[0], candidates };
  const infeasible: Plan = { label: "escalate", steps: [], peakExposure: round(peak), residualExposure: round(peak), estCostUnits: 0, feasible: false, reason: candidates.map((c) => `${c.label}: ${c.reason}`).slice(0, 3).join(" | ") };
  return { best: infeasible, candidates };
}

// Peak LP USDC under the public linear estimate (capped at the range's full-USDC amount, which the
// wallet does know). Used for planning only before a stress test is bought.
export function publicPeakLp(s: Snapshot, hiExposure: number) {
  const cap = s.unichain.lp.L * (Math.sqrt(s.unichain.lp.pb) - Math.sqrt(s.unichain.lp.pa));
  return Math.min(cap, Math.max(s.unichain.lpUsdc, hiExposure - otherUsdc(s)));
}

const hederaUnitsOf = (p: Plan) => p.steps.find((x) => x.chain === "hedera")?.reduceUnits ?? 0;
const uniUnitsOf = (p: Plan) => p.steps.find((x) => x.chain === "unichain")?.reduceUnits ?? 0;
const kind = (p: Plan) => (!p.feasible ? "escalate" : p.steps.length === 0 ? "hold" : p.steps.map((x) => x.chain).join("+"));

// Does the answer to this question change the decision by more than the mandate tolerance?
export function materiality(a: Plan, b: Plan, m: Mandate) {
  const tol = m.limits.sizeToleranceUnits;
  const dH = Math.abs(hederaUnitsOf(a) - hederaUnitsOf(b)), dU = Math.abs(uniUnitsOf(a) - uniUnitsOf(b));
  if (kind(a) !== kind(b)) return { material: true, why: `decision changes: ${a.label} vs ${b.label}` };
  if (dH > tol || dU > tol) return { material: true, why: `size per chain changes by ${Math.max(dH, dU).toFixed(2)} units > tolerance ${tol}` };
  return { material: false, why: `same decision; size difference ${Math.max(dH, dU).toFixed(2)} ≤ tolerance ${tol}` };
}

// Question 1: how much must be reduced? (stress test)
export function stressQuestion(s: Snapshot, m: Mandate): Question {
  const b = publicExposureBounds(s, m);
  const lo = bestPlan(s, m, b.lo, publicPeakLp(s, b.lo), publicUniCap(s, m, publicPeakLp(s, b.lo))).best;
  const hi = bestPlan(s, m, b.hi, publicPeakLp(s, b.hi), publicUniCap(s, m, publicPeakLp(s, b.hi))).best;
  const mat = materiality(lo, hi, m);
  return {
    kind: "stress_test",
    text: `What is the peak USDC exposure over ${m.goal.horizonHours} h under shocks ${m.goal.stressShocksPct.join("/")}%, and how many units must be reduced to stay at or below ${m.goal.maxUnits}?`,
    unknown: "peak exposure (units)",
    bounds: { lo: round(b.lo), hi: round(b.hi), source: b.source },
    planIfLo: lo, planIfHi: hi, material: mat.material, why: mat.why,
  };
}

// Question 2: given R, how much can Uniswap take within slippage? Public bounds: the largest
// quoted size that passes slippage (lo) vs the whole LP at the peak (hi). Worth buying only if the
// answer can change the plan AND the plan it could unlock saves more than the answer costs
// (value of information). priceUnits is the cheapest eligible exit-plan offer in units.
export function exitQuestion(s: Snapshot, m: Mandate, peak: number, peakLp: number, priceUnits = 0): Question {
  const scale = s.unichain.lpUsdc > 0 ? peakLp / s.unichain.lpUsdc : 1;
  const capLo = publicUniCap(s, m, peakLp);
  const capHi = peakLp;
  const R = unitsToReduce(peak, m);
  const lo = bestPlan(s, m, peak, peakLp, capLo).best, hi = bestPlan(s, m, peak, peakLp, capHi).best;
  const saving = lo.feasible && hi.feasible ? lo.estCostUnits - hi.estCostUnits : 0;
  let mat: { material: boolean; why: string };
  if (R > m.limits.maxSellUnits + m.limits.sizeToleranceUnits) mat = { material: false, why: `cut ${round(R)} exceeds the ${m.limits.maxSellUnits}-unit sell limit, so the agent escalates whatever the split` };
  else {
    const d = materiality(lo, hi, m);
    if (!d.material) mat = d;
    else if (!lo.feasible && hi.feasible) mat = { material: true, why: `${d.why}; without the answer the agent must hand the plan back` };
    else if (saving > priceUnits) mat = { material: true, why: `${d.why}; the answer could save ${round(saving, 2)} units, price ${round(priceUnits, 2)}` };
    else mat = { material: false, why: `${d.why}, but the best saving ${round(saving, 2)} units does not cover the price ${round(priceUnits, 2)}` };
  }
  return {
    kind: "exit_plan",
    text: `How should ${round(R)} units be split between Uniswap and SaucerSwap, and in what order, given quotes at several sizes?`,
    unknown: "Uniswap capacity within slippage (units)",
    bounds: { lo: round(capLo), hi: round(capHi), source: `largest passing quoted size ×${scale.toFixed(2)} vs whole LP at peak` },
    planIfLo: lo, planIfHi: hi, material: mat.material, why: mat.why,
  };
}

// Inputs sent to sellers. Only what the task needs.
export function stressInput(s: Snapshot, m: Mandate, seed: number) {
  return { limitUnits: m.goal.maxUnits, shocksPct: m.goal.stressShocksPct, hedera: { usdc: otherUsdc(s) }, lp: s.unichain.lp, horizonHours: m.goal.horizonHours, horizonSteps: 24, seed };
}
// reduceUnits is rounded UP to the cent: rounding down left the seller's split 0.003 units over
// the cap (found on the first live two-service run, dec-mxb5q8l2-ebde).
export function exitInput(s: Snapshot, m: Mandate, R: number, peakLp: number) {
  const scale = s.unichain.lpUsdc > 0 ? peakLp / s.unichain.lpUsdc : 1;
  return {
    reduceUnits: Math.ceil(R * 100 - 1e-9) / 100, maxSlippageBps: m.limits.maxSlippageBps, step: 0.5,
    hedera: { availableUsdc: s.hedera.usdc, gasUsd: GAS_UNITS.hedera, ladder: s.hedera.usdcToHbar },
    uniswap: { availableUsdc: peakLp, gasUsd: GAS_UNITS.unichain, ladder: s.unichain.usdcToWeth.map((q) => ({ in: q.in * scale, out: q.out })) },
  };
}

export function round(x: number, d = 2) {
  const f = 10 ** d;
  return Math.round(x * f) / f;
}
