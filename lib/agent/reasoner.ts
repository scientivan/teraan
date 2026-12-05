// Gemini's role: draft a mandate from plain language and explain decisions in plain language.
// It also states which seller it would pick; if that disagrees with policy.ts, policy wins and
// the mismatch is recorded. Numbers always come from code, never from the model.
import { generateWithFallback } from "../llm/gemini";
import type { Mandate } from "./types";

function parseJson<T>(text: string): T | null {
  try { return JSON.parse(text.replace(/^```(json)?|```$/gm, "").trim()) as T; } catch { return null; }
}

export async function explain(summary: unknown, policyChoice: string | null): Promise<{ narrative: string; agreed: boolean; model: string }> {
  const prompt = `You are the reasoning layer of a treasury agent. The deterministic policy already computed everything below.
Write a plain-language explanation (max 4 sentences) for a treasury operator: what the public data said, which question was worth paying for and why, what was bought or refused, and the final plan. Use only numbers present in the data.
Also say which seller listing you would have chosen (or "none").
Reply as JSON: {"narrative": string, "wouldChoose": string}
DATA: ${JSON.stringify(summary)}`;
  try {
    const r = await generateWithFallback(prompt, { json: true });
    const j = parseJson<{ narrative: string; wouldChoose: string }>(r.text);
    if (!j) return { narrative: r.text.slice(0, 600), agreed: true, model: r.modelVersion };
    const pick = (j.wouldChoose || "none").toLowerCase();
    const agreed = policyChoice ? pick.includes(policyChoice.split(".")[0]) : pick === "none" || pick === "";
    return { narrative: j.narrative, agreed, model: r.modelVersion };
  } catch (e) {
    return { narrative: `Explanation unavailable (${String(e).slice(0, 80)}). The decision above comes from the deterministic policy.`, agreed: true, model: "none" };
  }
}

// Plain-language goal -> mandate draft. The user must review and approve it; values are clamped.
export async function draftMandate(text: string, base: Mandate): Promise<Mandate> {
  const prompt = `Turn this treasury instruction into JSON with only these optional fields:
{"maxUnits": number, "horizonHours": number, "stressShocksPct": number[], "requirePathReplay": boolean, "maxSellUnits": number, "maxSlippageBps": number, "perCallHbar": number, "perSessionHbar": number}
Leave out anything the instruction does not say. Instruction: ${JSON.stringify(text)}`;
  const r = await generateWithFallback(prompt, { json: true });
  const j = parseJson<Record<string, unknown>>(r.text) ?? {};
  const num = (k: string, lo: number, hi: number, d: number) => { const v = Number(j[k]); return Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d; };
  const shocks = Array.isArray(j.stressShocksPct) ? (j.stressShocksPct as unknown[]).map(Number).filter((x) => Number.isFinite(x) && Math.abs(x) <= 50) : base.goal.stressShocksPct;
  return {
    ...base,
    revision: base.revision + 1,
    goal: { ...base.goal, maxUnits: num("maxUnits", 1, 10000, base.goal.maxUnits), horizonHours: num("horizonHours", 1, 168, base.goal.horizonHours), stressShocksPct: shocks.length ? shocks : base.goal.stressShocksPct, requiredScenarios: j.requirePathReplay === true ? ["fixed_shock", "path_replay"] : j.requirePathReplay === false ? ["fixed_shock"] : base.goal.requiredScenarios },
    limits: { ...base.limits, maxSellUnits: num("maxSellUnits", 0, 10000, base.limits.maxSellUnits), maxSlippageBps: num("maxSlippageBps", 1, 1000, base.limits.maxSlippageBps) },
    serviceBudget: { perCallHbar: num("perCallHbar", 0, 5, base.serviceBudget.perCallHbar), perSessionHbar: num("perSessionHbar", 0, 10, base.serviceBudget.perSessionHbar) },
    approvedAt: undefined,
  };
}

export const DEFAULT_MANDATE: Mandate = {
  id: "demo-treasury", revision: 1,
  goal: { asset: "USDC", maxUnits: 250, horizonHours: 24, stressShocksPct: [-20, -10, 10, 20], requiredScenarios: ["fixed_shock"] },
  limits: { maxSellUnits: 150, maxSlippageBps: 100, sizeToleranceUnits: 3, allowedActions: ["uni_decrease_lp", "uni_swap", "saucer_swap"], quoteMaxAgeSec: 600 },
  serviceBudget: { perCallHbar: 1, perSessionHbar: 1.5 },
};
