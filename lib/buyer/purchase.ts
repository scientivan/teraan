// Buyer side of one purchase. The agent uses this for every seller:
// 1. open a harness session with a fresh nonce and check the quote before sending anything
// 2. encrypt the input to the attested session key
// 3. get the 402, sign the Hedera transfer, send it with the request
// 4. re-run every evidence check locally, then decrypt the output
import { randomBytes } from "node:crypto";
import type { PaymentRequired } from "@x402/core/types";
import { decryptFrom, encryptTo, ephemeralKeypair, toHex, type Box } from "../harness/crypto";
import { verifyEvidence, type Check } from "../harness/verify";
import type { MockQuote, ModelReceipt } from "../harness/attest";
import type { ResolvedListing } from "../ens/read";
import { buyerX402 } from "../x402/client";
import { encodeHeader } from "../x402/server";

export type PurchaseResult = {
  listing: string;
  accepted: boolean;
  checks: Check[];
  output?: { result: unknown; explanation: string };
  receipt?: ModelReceipt;
  quote?: MockQuote;
  settlementTx?: string;
  refusedBy: "none" | "seller_gate" | "buyer_recheck";
};

export async function purchase(params: {
  listing: ResolvedListing; input: unknown; buyerAccountId: string; buyerKey: string;
}): Promise<PurchaseResult> {
  const { listing } = params;
  const buyerNonce = "0x" + randomBytes(32).toString("hex");
  const sessionRes = await fetch(`${listing.endpoint}/session`, {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ buyerNonce }),
  });
  if (!sessionRes.ok) throw new Error(`session failed: ${sessionRes.status} ${await sessionRes.text()}`);
  const { sessionId, quote } = (await sessionRes.json()) as { sessionId: string; quote: MockQuote };

  const eph = ephemeralKeypair();
  const encryptedInput: Box = encryptTo(quote.sessionPubKey, eph.priv, params.input);
  const body = JSON.stringify({ sessionId, buyerNonce, buyerPubKey: toHex(eph.pub), encryptedInput });

  const first = await fetch(listing.endpoint, { method: "POST", headers: { "content-type": "application/json" }, body });
  if (first.status !== 402) throw new Error(`expected 402, got ${first.status} ${await first.text()}`);
  const required = (await first.json()) as PaymentRequired;
  const req = required.accepts[0];
  if (req.payTo !== listing.payTo) throw new Error(`payTo ${req.payTo} does not match ENS ${listing.payTo}`);

  const payment = await buyerX402(params.buyerAccountId, params.buyerKey).createPaymentPayload(required);
  const paid = await fetch(listing.endpoint, {
    method: "POST", headers: { "content-type": "application/json", "PAYMENT-SIGNATURE": encodeHeader(payment) }, body,
  });
  const res = (await paid.json()) as {
    settled: boolean; evidence?: { ok: boolean; checks: Check[] }; receipt?: ModelReceipt; quote?: MockQuote;
    executedMethodHash?: string; sealedOutput?: Box; settlement?: { transaction?: string }; error?: string; reason?: string;
  };
  if (!res.settled) {
    if (!res.evidence) throw new Error(`purchase failed: ${paid.status} ${res.error} ${res.reason ?? ""}`);
    return { listing: listing.name, accepted: false, checks: res.evidence.checks, receipt: res.receipt, quote: res.quote, refusedBy: "seller_gate" };
  }

  // Do not trust the seller's own verdict: check again against what ENS says.
  const mine = await verifyEvidence({
    quote: res.quote!, buyerNonce, executedMethodHash: res.executedMethodHash!, receipt: res.receipt!,
    ens: { methodHash: listing.methodHash, model: listing.model, status: listing.status, proofValid: listing.proofValid },
  });
  const checks = mine.checks;
  const output = decryptFrom(quote.sessionPubKey, eph.priv, res.sealedOutput!) as PurchaseResult["output"];
  return {
    listing: listing.name, accepted: checks.every((c) => c.ok), checks, output, receipt: res.receipt, quote: res.quote,
    settlementTx: res.settlement?.transaction, refusedBy: checks.every((c) => c.ok) ? "none" : "buyer_recheck",
  };
}
