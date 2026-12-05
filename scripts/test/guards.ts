// Behaviour tests that move no funds. Prints PASS/FAIL per case and exits non-zero on failure.
//  1. Deadline: with 45 s left, offers whose ETA plus checks exceed it are not bought.
//  2. Stale quote: executing a decision whose snapshot is older than quoteMaxAgeSec stops at the
//     guard, before any transaction is signed.
//  3. Notify only: a decision with outcome "notify" is refused by execute.
// Usage: npx tsx scripts/test/guards.ts runs/<decision>.json
import { readFileSync } from "node:fs";
import "../env";
import { chooseSeller, resolveMarket } from "../../lib/agent/market";
import { execute } from "../../lib/agent/execute";
import { DEFAULT_MANDATE } from "../../lib/agent/defaults";
import type { Decision } from "../../lib/agent/types";

let failed = 0;
const check = (name: string, ok: boolean, detail: string) => { console.log(`${ok ? "PASS" : "FAIL"} ${name}: ${detail}`); if (!ok) failed++; };

async function main() {
  const market = await resolveMarket();
  const late = chooseSeller(market, "stress_test", DEFAULT_MANDATE, 0, [], 45);
  const a = late.verdicts.find((v) => v.name.startsWith("stress-a"))!;
  const b = late.verdicts.find((v) => v.name.startsWith("stress-b"))!;
  check("deadline", a.ok && !b.ok && /deadline/.test(b.reason), `45 s left: stress-a (eta 20 s) ${a.reason}; stress-b (eta 40 s) ${b.reason}`);

  const d = JSON.parse(readFileSync(process.argv[2], "utf8")) as Decision;
  const approval = { approvedRevision: d.mandate.revision, approvedAt: new Date().toISOString() };
  const ageSec = (Date.now() - Date.parse(d.snapshot.takenAt)) / 1000;
  // Safety: a fresh decision would really execute. Only run with a decision older than the limit.
  if (ageSec <= d.mandate.limits.quoteMaxAgeSec) throw new Error(`decision is only ${ageSec.toFixed(0)} s old; pick an older one`);
  const stale = await execute(d, approval);
  const qa = stale.guard.find((g) => g.id === "quote_age")!;
  check("stale quote", ageSec > d.mandate.limits.quoteMaxAgeSec ? !qa.ok && stale.steps.length === 0 : true, `${qa.detail}; steps executed ${stale.steps.length}`);

  const n = await execute({ ...d, outcome: "notify" }, approval);
  const og = n.guard.find((g) => g.id === "outcome")!;
  check("notify only", !og.ok && n.steps.length === 0, `${og.detail}; steps executed ${n.steps.length}`);
  process.exit(failed ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
