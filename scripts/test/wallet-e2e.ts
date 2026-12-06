// End-to-end check of the wallet execution path against a running app (default localhost:3000).
// It plays the browser: decides with an explicit owner, then loops /api/agent/wallet, signing each
// returned transaction with the matching local testnet key (as MetaMask would) and posting the hash.
// Usage: npx tsx scripts/test/wallet-e2e.ts [cap]   (cap defaults to the hard-case preset, 230)
import "../env";
import { createWalletClient, http, type Hex } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { hederaTestnet, unichainSepolia } from "viem/chains";
import { DEFAULT_MANDATE } from "../../lib/agent/defaults";
import { HEDERA_TESTNET } from "../../lib/networks";

const BASE = process.env.APP_URL || "http://localhost:3000";
const keys: Record<string, Hex> = {};
for (const n of ["EVM", "BUYER"]) { const k = ("0x" + process.env[`${n}_KEY`]!.replace(/^0x/, "")) as Hex; keys[privateKeyToAccount(k).address.toLowerCase()] = k; }

async function sse(path: string, body: unknown) {
  const t = await (await fetch(BASE + path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) })).text();
  const out: Record<string, any> = {}; let ev = "";
  for (const l of t.split("\n")) { if (l.startsWith("event: ")) ev = l.slice(7); else if (l.startsWith("data: ")) { const d = JSON.parse(l.slice(6)); if (ev === "step") console.log(" ", d.phase, String(d.message).slice(0, 160)); else out[ev] = d; } }
  return out;
}
(async () => {
  const cap = Number(process.argv[2] || 230);
  const mandate = { ...structuredClone(DEFAULT_MANDATE), revision: 1, approvedAt: new Date().toISOString(), goal: { ...DEFAULT_MANDATE.goal, maxUnits: cap, scope: (process.env.SCOPE as "all" | "hedera") || "all" } };
  const owner = { hederaEvm: process.env.BUYER_WALLET, uniWallet: process.env.EVM_WALLET, tokenId: process.env.UNI_LP_TOKEN_ID || "418394" };
  const r = await sse("/api/agent/decide", { mandate, owner });
  if (!r.decision) return console.log("no decision", r.error);
  const { decision, mac } = r.decision;
  console.log("outcome", decision.outcome, decision.planAfter.label);
  if (decision.outcome !== "act" || process.argv[3] !== "exec") return;
  const sent: { label: string; chain: string; hash: Hex }[] = [];
  for (let round = 0; round < 6; round++) {
    const j = await (await fetch(BASE + "/api/agent/wallet", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ decision, mac, approvedRevision: 1, sent }) })).json();
    if (j.error || j.note) return console.log("stop:", j.error ?? j.note);
    if (j.execution) return console.log(JSON.stringify(j.execution.steps.map((s: any) => [s.chain, s.action, s.status, s.detail, s.txs[0]?.url]), null, 1), "residual", j.execution.residualAfter, "hcs", j.execution.hcsSeq);
    for (const t of j.next) {
      const key = keys[t.from.toLowerCase()]; if (!key) return console.log("no key for", t.from);
      const chain = t.chain === "unichain" ? unichainSepolia : hederaTestnet;
      const rpc = t.chain === "unichain" ? (process.env.UNICHAIN_SEPOLIA_RPC_URL || "https://sepolia.unichain.org") : HEDERA_TESTNET.jsonRpc;
      const w = createWalletClient({ account: privateKeyToAccount(key), chain, transport: http(rpc) });
      const hash = await w.sendTransaction({ to: t.to, data: t.data, value: BigInt(t.value), gas: BigInt(t.gas) });
      console.log("  signed", t.label, t.detail, hash);
      sent.push({ label: t.label, chain: t.chain, hash });
    }
  }
})();
