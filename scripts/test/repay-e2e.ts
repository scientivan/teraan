// End-to-end check of the repay goal against a running app (default localhost:3000):
// plan (buys repay.teraan.eth), then with "exec" approve and execute with DEMO_PASSCODE.
// Usage: npx tsx scripts/test/repay-e2e.ts [exec]
import "../env";
async function sse(path: string, body: unknown) {
  const r = await fetch("http://localhost:3000" + path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  const t = await r.text(); const out: Record<string, any> = {};
  let ev = "";
  for (const l of t.split("\n")) { if (l.startsWith("event: ")) ev = l.slice(7); else if (l.startsWith("data: ")) { const d = JSON.parse(l.slice(6)); if (ev === "step") console.log(" ", d.phase, String(d.message).slice(0, 200)); else out[ev] = d; } }
  return out;
}
(async () => {
  const a = await sse("/api/agent/repay", { mandateRevision: 7 });
  if (a.error) return console.log("ERR", a.error);
  const p = a.plan.plan; console.log("verdict", p.verdict, p.reason, "checks", p.purchase?.checks?.filter((c: any) => c.ok).length + "/" + p.purchase?.checks?.length, "hcs", p.purchase?.hcsSeq);
  if (p.verdict !== "approve" || process.argv[2] !== "exec") return;
  const b = await sse("/api/agent/repay/execute", { ...a.plan, passcode: process.env.DEMO_PASSCODE, mandateRevision: 7 });
  console.log(JSON.stringify(b.result ?? b.error, null, 1));
})();
