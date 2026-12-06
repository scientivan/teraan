// End-to-end check of loan repayment from the user's wallet against a running app: plan with an
// explicit borrower, then loop /api/agent/repay/wallet, signing each transaction with the local
// testnet key of the borrower (as MetaMask would). Usage: npx tsx scripts/test/repay-wallet-e2e.ts
import "../env";
import { createWalletClient, http, type Hex } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { unichainSepolia } from "viem/chains";

const BASE = process.env.APP_URL || "http://localhost:3000";
(async () => {
  const key = ("0x" + process.env.BUYER_KEY!.replace(/^0x/, "")) as Hex, me = privateKeyToAccount(key).address;
  const t = await (await fetch(BASE + "/api/agent/repay", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ mandateRevision: 1, borrower: me }) })).text();
  let ev = "", signed: any = null;
  for (const l of t.split("\n")) { if (l.startsWith("event: ")) ev = l.slice(7); else if (l.startsWith("data: ")) { const d = JSON.parse(l.slice(6)); if (ev === "step") console.log(" ", d.phase, String(d.message).slice(0, 160)); if (ev === "plan") signed = d; if (ev === "error") console.log("ERR", d.message); } }
  if (!signed || signed.plan.verdict !== "approve") return console.log("no approved plan", signed?.plan?.reason);
  const w = createWalletClient({ account: privateKeyToAccount(key), chain: unichainSepolia, transport: http(process.env.UNICHAIN_SEPOLIA_RPC_URL || "https://sepolia.unichain.org") });
  const sent: { label: string; chain: string; hash: Hex }[] = [];
  for (let round = 0; round < 5; round++) {
    const j = await (await fetch(BASE + "/api/agent/repay/wallet", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...signed, mandateRevision: 1, sent }) })).json();
    if (j.error || j.note) return console.log("stop:", j.error ?? j.note);
    if (j.result) return console.log(JSON.stringify(j.result, null, 1));
    for (const x of j.next) { const hash = await w.sendTransaction({ to: x.to, data: x.data, value: BigInt(x.value), gas: BigInt(x.gas) }); console.log("  signed", x.label, x.detail, hash); sent.push({ label: x.label, chain: x.chain, hash }); }
  }
})();
