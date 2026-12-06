// End-to-end check of seller self-service against a running app, signing as the seller's wallet
// would: seal the template method to the CVM key, sign the EIP-712 listing request, publish, verify.
// Usage: npx tsx scripts/test/sell-e2e.ts <label> [KEY_ENV=SELLER_B_KEY] [payTo]
import "../env";
import { privateKeyToAccount } from "viem/accounts";
import type { Hex } from "viem";
import { encryptTo, ephemeralKeypair, sha256Hex, toHex } from "../../lib/harness/crypto";
import { TEMPLATES } from "../../lib/sellers/templates";
import { REQUEST_TYPES, requestDomain, type ListingRequest } from "../../lib/ens/listing-request";

const BASE = process.env.APP_URL || "http://localhost:3000";
(async () => {
  const label = process.argv[2]; if (!label) throw new Error("usage: sell-e2e.ts <label>");
  const acct = privateKeyToAccount(("0x" + process.env[process.argv[3] || "SELLER_B_KEY"]!.replace(/^0x/, "")) as Hex);
  const source = TEMPLATES.stress_test.source;
  const k = await (await fetch(BASE + "/api/sell/seal-key")).json();
  const eph = ephemeralKeypair();
  const sealed = { ephPub: toHex(eph.pub), box: encryptTo(k.sealPubKey, eph.priv, source), methodHash: sha256Hex(source) };
  const req: ListingRequest = { ensName: `${label}.teraan.eth`, name: label, description: "Self-service test listing, fixed ETH shocks.", service: "stress_test", version: process.env.SELL_VERSION || "1.0.0", methodHash: sealed.methodHash, model: "gemini-3.5-flash-lite", price: "0.2 HBAR", payTo: process.argv[4] || process.env.SELLER_B_ACCOUNT_ID || "0.0.11749802", coverage: JSON.stringify(TEMPLATES.stress_test.coverage), etaSec: 20, sealedSha256: sha256Hex(JSON.stringify(sealed)) };
  const signature = await acct.signTypedData({ domain: requestDomain, types: REQUEST_TYPES, primaryType: "ListingRequest", message: { ...req, etaSec: BigInt(req.etaSec) } });
  const p = await (await fetch(BASE + "/api/sell/publish", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ req, signature, sealed }) })).json();
  console.log("publish", p);
  if (p.error) return;
  await new Promise((r) => setTimeout(r, 6000));
  console.log("verify", JSON.stringify(await (await fetch(BASE + "/api/sell/verify", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name: req.ensName }) })).json(), null, 1));
  await new Promise((r) => setTimeout(r, 6000));
  const m = await (await fetch(BASE + "/api/market")).json();
  const l = m.listings.find((x: { name: string }) => x.name === req.ensName);
  console.log("market", l ? { name: l.name, status: l.status, proofValid: l.proofValid, price: l.price, endpoint: l.endpoint } : "not listed");
})();
