// Runs one full agent decision from the command line against a running app.
// Usage: npx tsx scripts/agent.ts [--execute] [--path] [--cap=230] [--notify] [--hedera-only] [--slip=50] [--base=http://localhost:3000]
import { writeFileSync, mkdirSync } from "node:fs";
import "./env";
import { decide } from "../lib/agent/decide";
import { execute } from "../lib/agent/execute";
import { DEFAULT_MANDATE } from "../lib/agent/reasoner";
import type { Mandate } from "../lib/agent/types";

const arg = (k: string) => process.argv.find((a) => a.startsWith(`--${k}`));
async function main() {
  const m: Mandate = structuredClone(DEFAULT_MANDATE);
  if (arg("path")) m.goal.requiredScenarios = ["fixed_shock", "path_replay"];
  const cap = arg("cap"); if (cap) m.goal.maxUnits = Number(cap.split("=")[1]);
  if (arg("notify")) m.goal.onBreach = "notify";
  if (arg("hedera-only")) m.goal.scope = "hedera";
  const slip = arg("slip"); if (slip) m.limits.maxSlippageBps = Number(slip.split("=")[1]);
  const base = arg("base")?.split("=")[1] ?? "http://localhost:3000";
  const d = await decide({ mandate: m, baseUrl: base, emit: (e) => console.log(`[${e.phase}] ${e.message}`) });
  mkdirSync("runs", { recursive: true });
  writeFileSync(`runs/${d.id}.json`, JSON.stringify(d, null, 2));
  console.log(`\noutcome=${d.outcome} fees=${d.feesPaidHbar} HBAR plan=${d.planAfter.label} saved runs/${d.id}.json`);
  if (arg("execute") && d.outcome === "act") {
    const x = await execute(d, { approvedRevision: m.revision, approvedAt: new Date().toISOString() }, (e) => console.log(`[${e.phase}] ${e.message}`));
    writeFileSync(`runs/${d.id}.exec.json`, JSON.stringify(x, null, 2));
    for (const st of x.steps) console.log(st.chain, st.status, st.detail, st.txs.map((t) => t.url).join(" "));
  }
}
main().catch((e) => { console.error(e); process.exit(1); });
