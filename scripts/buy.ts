// End-to-end purchase against a running app (default http://localhost:3000).
// Usage: npx tsx scripts/buy.ts stress-a [baseUrl]
import "./env";
import type { Hex } from "viem";
import { need, opt } from "./env";
import { readListing } from "../lib/ens/read";
import { purchase } from "../lib/buyer/purchase";
import { accountIdFor } from "../lib/hedera/client";
import { ENS_RESOLVER } from "../lib/sellers/registry";
import { logDecision } from "../lib/hedera/hcs";
import { hashscanTopic } from "../lib/hedera/client";

const SAMPLE = {
  limitUnits: 60, shocksPct: [-20, -10, 0, 10, 20], hedera: { usdc: 31.9 },
  lp: { L: 2.2, pa: 2200, pb: 3000, p: 2370 }, seed: 42,
};

async function main() {
  const label = process.argv[2] || "stress-a";
  const base = process.argv[3] || opt("LOCAL_URL", "http://localhost:3000");
  const listing = await readListing(`${label}.teraan.eth`, need("ENS_VERIFIER_WALLET") as Hex, ENS_RESOLVER);
  listing.endpoint = listing.endpoint.replace(/^https?:\/\/[^/]+/, base);
  console.log(`ENS ${listing.name}: price ${listing.price} payTo ${listing.payTo} model ${listing.model} status ${listing.status} proofValid ${listing.proofValid}`);
  const buyer = await accountIdFor(need("BUYER_WALLET"));
  const r = await purchase({ listing, input: SAMPLE, buyerAccountId: buyer, buyerKey: need("BUYER_KEY") });
  for (const c of r.checks) console.log(`${c.ok ? "PASS" : "FAIL"} ${c.id}: ${c.detail}`);
  console.log(`accepted=${r.accepted} refusedBy=${r.refusedBy} settlementTx=${r.settlementTx ?? "none"}`);
  if (r.output) console.log("explanation:", r.output.explanation.slice(0, 300));
  const failed = r.checks.filter((c) => !c.ok).map((c) => c.id);
  const log = await logDecision({
    kind: r.accepted ? "purchase_accepted" : "purchase_rejected", decisionId: `buy-${Date.now()}`,
    listing: listing.name, version: listing.version, reason: r.accepted ? "all checks passed" : `failed: ${failed.join(",")}`,
    digest: r.receipt?.responseSha256, txIds: r.settlementTx ? [r.settlementTx] : [],
  });
  if (log) console.log(`HCS seq ${log.sequence} ${hashscanTopic(log.topicId)}`);
}
main().catch((e) => { console.error(e); process.exit(1); });
