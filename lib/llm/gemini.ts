// Gemini wrapper.
// - generateWithFallback: the agent's own reasoning. Tries GEMINI_MODELS in order and moves to the
//   next model when one is rate limited, so the demo keeps running on free-tier quotas.
// - generateWithModel: seller methods. Uses exactly the model the seller promised on ENS and never
//   falls back, because a silent model change is precisely what the buyer's check must catch.
import { GoogleGenAI } from "@google/genai";

export type LlmResult = { text: string; modelVersion: string; requestedModel: string };

let client: GoogleGenAI | null = null;
function ai(): GoogleGenAI {
  if (!client) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) throw new Error("Missing GEMINI_API_KEY");
    client = new GoogleGenAI({ apiKey });
  }
  return client;
}

export function configuredModels(): string[] {
  return (process.env.GEMINI_MODELS || "gemini-3.6-flash,gemini-3.5-flash-lite,gemini-3.1-flash-lite")
    .split(",").map((m) => m.trim()).filter(Boolean);
}

function isRateLimit(e: unknown): boolean {
  const s = String((e as { message?: string })?.message ?? e);
  return /429|RESOURCE_EXHAUSTED|quota|rate limit|overloaded|503|UNAVAILABLE/i.test(s);
}

export async function generateWithModel(model: string, prompt: string, opts: { json?: boolean } = {}): Promise<LlmResult> {
  const res = await ai().models.generateContent({
    model,
    contents: prompt,
    config: opts.json ? { responseMimeType: "application/json", temperature: 0.2 } : { temperature: 0.2 },
  });
  return { text: res.text ?? "", modelVersion: res.modelVersion ?? model, requestedModel: model };
}

export async function generateWithFallback(prompt: string, opts: { json?: boolean } = {}): Promise<LlmResult> {
  let lastError: unknown;
  for (const model of configuredModels()) {
    try {
      return await generateWithModel(model, prompt, opts);
    } catch (e) {
      lastError = e;
      if (!isRateLimit(e)) throw e;
      console.warn(`[gemini] ${model} rate limited, trying next model`);
    }
  }
  throw lastError;
}
