// Maps a goal or category the user typed to one Teraan supports today, or says honestly that it is
// not supported yet. Gemini reads the text; if it is unavailable a keyword match decides.
import { generateWithFallback } from "@/lib/llm/gemini";

const OPTIONS = {
  goal: {
    exposure: "Limit stablecoin exposure: keep USDC held across Hedera and a Uniswap position under a cap, selling some if a price shock would break it.",
    lp: "Reset the Uniswap LP range: find a safer price range for a liquidity position and move it.",
    repay: "Repay the Morpho loan: get enough USDC (swapping WETH on Uniswap if short) and repay a Morpho Blue loan.",
  },
  category: {
    stress_test: "Stress test: how much USDC is at risk if ETH moves by fixed shocks or replayed price paths.",
    exit_plan: "Exit plan: which trades, on which venue and in what order, cut a position within limits.",
    lp_range: "LP range: which Uniswap price range better protects a liquidity position.",
    debt_repay: "Debt repayment: how to get enough USDC to repay a loan.",
  },
} as const;

const KEYWORDS: Record<string, RegExp> = {
  exposure: /expos|stable|usdc|cap|risk|shock|crash|drop|protect/i,
  lp: /\blp\b|liquidity|range|uniswap|pool|rebalanc/i,
  repay: /repay|loan|debt|borrow|morpho|liquidat/i,
  stress_test: /stress|shock|risk|crash|drop|scenario/i,
  exit_plan: /exit|sell|reduce|unwind|route|split/i,
  lp_range: /\blp\b|liquidity|range|pool/i,
  debt_repay: /repay|loan|debt|borrow|liquidat/i,
};

export async function POST(request: Request) {
  const { text, kind } = (await request.json()) as { text?: string; kind?: "goal" | "category" };
  const k = kind === "category" ? "category" : "goal";
  const input = String(text ?? "").trim().slice(0, 400);
  if (!input) return Response.json({ error: "Write what you want first." }, { status: 400 });
  const opts = OPTIONS[k] as Record<string, string>;
  const prompt = `A user of a DeFi app typed this ${k === "goal" ? "goal for their AI agent" : "category for an expert method they want to sell"}:
"""${input}"""
Supported ${k === "goal" ? "goals" : "categories"} today:
${Object.entries(opts).map(([id, d]) => `- ${id}: ${d}`).join("\n")}
Rules:
- Return "match" only when the supported option does what the text asks. Being about the same asset or protocol is not enough.
- Example: "protect my USDC if ETH crashes" is "exposure" (or "stress_test").
- Protecting USDC or stablecoin holdings from an ETH price drop, or capping how much USDC is held, is "exposure" for goals and "stress_test" for categories.
- Repaying or managing a loan is "repay" / "debt_repay". A loan is involved only if the text mentions a loan, debt, borrowing or liquidation.
- Otherwise return null for "match", and put the closest supported id in "closest" only if it would genuinely help; else null.
Reply as JSON: {"match": string or null, "closest": string or null, "reason": string (one short sentence to the user, plain words, no ids)}`;
  try {
    const r = await generateWithFallback(prompt, { json: true });
    const j = JSON.parse(r.text.replace(/^```(?:json)?|```$/g, "").trim()) as { match: string | null; closest: string | null; reason: string };
    // A loan answer for text that never mentions a loan is a model slip; fall back to keywords.
    const loanless = (x: string | null) => (x === "repay" || x === "debt_repay") && !/loan|debt|borrow|liquidat|repay|morpho/i.test(input);
    const valid = (x: string | null) => (x && x in opts && !loanless(x) ? x : null);
    if (loanless(j.match)) {
      const hit = Object.keys(opts).find((id) => KEYWORDS[id]?.test(input) && !loanless(id)) ?? null;
      return Response.json({ match: hit, closest: hit, reason: hit ? "This is about the USDC you hold, which this goal caps." : "No supported option matches these words yet.", source: "keywords" });
    }
    return Response.json({ match: valid(j.match), closest: valid(j.closest), reason: String(j.reason ?? "").slice(0, 240), source: "gemini" });
  } catch {
    const hit = Object.keys(opts).find((id) => KEYWORDS[id]?.test(input)) ?? null;
    return Response.json({ match: null, closest: hit, reason: hit ? "Gemini is unavailable, so this is a keyword guess at the closest supported option." : "Gemini is unavailable and no supported option matches these words.", source: "keywords" });
  }
}
