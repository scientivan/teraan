// Checks which Gemini models answer with the configured key and which version the API reports.
// Usage: npx tsx scripts/llm-check.ts model1 model2 ...
import "./env";
import { configuredModels, generateWithModel } from "../lib/llm/gemini";

async function main() {
  const models = process.argv.slice(2).length ? process.argv.slice(2) : configuredModels();
  for (const m of models) {
    try {
      const r = await generateWithModel(m, "Reply with the single word: ok");
      console.log(`OK   ${m} -> ${JSON.stringify(r.text.trim())} modelVersion=${r.modelVersion}`);
    } catch (e) {
      console.log(`FAIL ${m} -> ${String(e).slice(0, 140)}`);
    }
  }
}
main();
