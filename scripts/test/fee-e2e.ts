// End-to-end check of the wallet-funded fee account against a running app, signing as a wallet
// would: personal_sign the authorisation, send HBAR on Hedera's JSON-RPC relay, run one agent
// decision paid from the fee account, then return the unspent HBAR.
// Usage: npx tsx scripts/test/fee-e2e.ts [fundHbar=1.2] [cap=230]
import "../env";
import { createWalletClient, http, parseEther, type Hex } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { hederaTestnet } from "viem/chains";
import { DEFAULT_MANDATE } from "../../lib/agent/defaults";

const BASE = process.env.APP_URL || "http://localhost:3000";
const post = async (p: string, b: unknown) => (await fetch(BASE + p, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(b) })).json();
(async () => {
  const fund = Number(process.argv[2] ?? 1.2), cap = Number(process.argv[3] ?? 230);
  const acct = privateKeyToAccount(("0x" + process.env.BUYER_KEY!.replace(/^0x/, "")) as Hex);
  const mandateId = `fee-test-${Date.now().toString(36)}`;
  const message = `Teraan: open a fee account for mandate ${mandateId}, owned by ${acct.address.toLowerCase()}. Expert answers for this mandate are paid from it. Unspent HBAR returns to this address.`;
  const auth = { owner: acct.address, mandateId, signature: await acct.signMessage({ message }) };
  const st = await post("/api/fee", { auth, action: "status" });
  console.log("fee account", st);
  const w = createWalletClient({ account: acct, chain: hederaTestnet, transport: http("https://testnet.hashio.io/api") });
  const h = await w.sendTransaction({ to: st.evm, value: parseEther(String(fund)) });
  console.log("funded", h);
  for (let i = 0; i < 10; i++) { await new Promise((r) => setTimeout(r, 3000)); const s = await post("/api/fee", { auth, action: "status" }); if (s.balanceHbar > 0) { console.log("balance", s); break; } }
  const mandate = { ...structuredClone(DEFAULT_MANDATE), id: mandateId, approvedAt: new Date().toISOString(), goal: { ...DEFAULT_MANDATE.goal, maxUnits: cap } };
  const t = await (await fetch(BASE + "/api/agent/decide", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ mandate, feeAuth: auth }) })).text();
  let ev = "";
  for (const l of t.split("\n")) { if (l.startsWith("event: ")) ev = l.slice(7); else if (l.startsWith("data: ")) { const d = JSON.parse(l.slice(6)); if (ev === "step" && /budget|purchase/.test(d.phase)) console.log(" ", d.phase, String(d.message).slice(0, 170)); if (ev === "decision") console.log("outcome", d.decision.outcome, "fees", d.decision.feesPaidHbar); if (ev === "error") console.log("ERR", d.message); } }
  console.log("after decide", await post("/api/fee", { auth, action: "status" }));
  console.log("refund", await post("/api/fee", { auth, action: "refund" }));
  console.log("final", await post("/api/fee", { auth, action: "status" }));
})();
