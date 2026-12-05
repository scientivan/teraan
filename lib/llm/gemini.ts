// Gemini wrapper with live model discovery.
// - generateWithFallback: the agent's own reasoning. Candidates = GEMINI_MODELS first, then every text
//   model the key can list (newest flash-lite / flash first). A model that is rate limited is skipped
//   for a cool-down; a model the key cannot use (404, retired) is skipped for the life of the process.
// - generateFromAllowed: seller methods. Tries only the models the seller published on ENS, in order.
//   It never leaves that list, because a model outside it is exactly what the buyer's check must catch.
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

// Text models only: gemini-<version>-flash | flash-lite | pro. Image, audio, preview and codenames are left out.
const TEXT_MODEL = /^gemini-(\d+(?:\.\d+)?)-(flash-lite|flash|pro)$/;
const TIER_RANK: Record<string, number> = { "flash-lite": 0, flash: 1, pro: 2 };
let listed: { at: number; models: string[] } | null = null;
const LIST_TTL_MS = 10 * 60_000;

async function listedModels(): Promise<string[]> {
  if (listed && Date.now() - listed.at < LIST_TTL_MS) return listed.models;
  const names: string[] = [];
  try {
    const pager = await ai().models.list({ config: { pageSize: 100 } });
    for await (const m of pager) {
      const name = (m.name ?? "").replace(/^models\//, "");
      if (TEXT_MODEL.test(name) && m.supportedActions?.includes("generateContent")) names.push(name);
    }
  } catch (e) {
    console.warn(`[gemini] model list failed, using GEMINI_MODELS only: ${String(e).slice(0, 120)}`);
  }
  names.sort((a, b) => {
    const [, va, ta] = a.match(TEXT_MODEL)!, [, vb, tb] = b.match(TEXT_MODEL)!;
    return TIER_RANK[ta] - TIER_RANK[tb] || Number(vb) - Number(va);
  });
  listed = { at: Date.now(), models: names };
  return names;
}

// Health per model, shared by every request served by this process.
const coolUntil = new Map<string, number>();
const dead = new Set<string>();
const COOL_MS = 60_000;
const MODEL_TIMEOUT_MS = Number(process.env.GEMINI_TIMEOUT_MS || 20_000);

function classify(e: unknown): "rate" | "gone" | "other" {
  const s = String((e as { message?: string })?.message ?? e);
  if (/429|RESOURCE_EXHAUSTED|quota|rate limit|overloaded|503|UNAVAILABLE|timeout|timed out|aborted|DEADLINE/i.test(s)) return "rate";
  if (/404|NOT_FOUND|no longer available|not supported for generateContent/i.test(s)) return "gone";
  return "other";
}

export async function generateWithModel(model: string, prompt: string, opts: { json?: boolean } = {}): Promise<LlmResult> {
  const res = await ai().models.generateContent({
    model,
    contents: prompt,
    // A model can hang instead of failing (seen with gemini-3.7-flash). Cap each call so the next model gets a turn.
    config: { temperature: 0.2, httpOptions: { timeout: MODEL_TIMEOUT_MS }, ...(opts.json ? { responseMimeType: "application/json" } : {}) },
  });
  return { text: res.text ?? "", modelVersion: res.modelVersion ?? model, requestedModel: model };
}

async function tryInOrder(models: string[], prompt: string, opts: { json?: boolean }, waited = false): Promise<LlmResult> {
  const now = Date.now();
  const ready = models.filter((m) => !dead.has(m) && (coolUntil.get(m) ?? 0) <= now);
  // If every model is cooling down, try them anyway rather than fail without asking.
  const order = ready.length ? ready : models.filter((m) => !dead.has(m));
  let lastError: unknown = new Error(`no usable Gemini model among ${models.join(", ")}`);
  for (const model of order) {
    try {
      return await generateWithModel(model, prompt, opts);
    } catch (e) {
      lastError = e;
      const kind = classify(e);
      if (kind === "other") throw e;
      if (kind === "gone") dead.add(model); else coolUntil.set(model, Date.now() + COOL_MS);
      console.warn(`[gemini] ${model} ${kind === "gone" ? "unavailable to this key" : "rate limited"}, trying next model`);
    }
  }
  // Every model was busy. Wait once for the earliest cool-down to end (at most 30 s), then retry.
  const live = models.filter((m) => !dead.has(m));
  if (!waited && live.length) {
    const wait = Math.min(30_000, Math.max(1_000, Math.min(...live.map((m) => (coolUntil.get(m) ?? 0) - Date.now()))));
    await new Promise((r) => setTimeout(r, wait));
    return tryInOrder(models, prompt, opts, true);
  }
  throw lastError;
}

export async function candidateModels(): Promise<string[]> {
  return [...new Set([...configuredModels(), ...(await listedModels())])];
}

export async function generateWithFallback(prompt: string, opts: { json?: boolean } = {}): Promise<LlmResult> {
  return tryInOrder(await candidateModels(), prompt, opts);
}

export { parseModels } from "./models";

export async function generateFromAllowed(allowed: string[], prompt: string, opts: { json?: boolean } = {}): Promise<LlmResult> {
  return tryInOrder(allowed, prompt, opts);
}
