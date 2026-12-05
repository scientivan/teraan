// Buyer side of one purchase. The agent uses this for every seller:
// 1. open a harness session with a fresh nonce and check the quote before sending anything
// 2. encrypt the input to the attested session key
// 3. get the 402, sign the Hedera transfer, send it with the request
// 4. re-run every evidence check locally, then decrypt the output
import { randomBytes } from "node:crypto";
import type { PaymentPayload, PaymentRequired } from "@x402/core/types";
import { decryptFrom, encryptTo, ephemeralKeypair, toHex, type Box } from "../harness/crypto";
import { verifyEvidence, type Check } from "../harness/verify";
import type { MockQuote, ModelReceipt } from "../harness/attest";
import type { ResolvedListing } from "../ens/read";
import { buyerX402 } from "../x402/client";
import { encodeHeader } from "../x402/server";
import { Transaction } from "@hashgraph/sdk";

// The x402 Hedera payment is one signed transaction with a fixed transaction ID. Submitting it
// twice cannot move money twice (Hedera rejects the duplicate), and the mirror node can tell
// whether it reached consensus. Both make a retry after a lost response safe.
function paymentTxId(payment: PaymentPayload): string | undefined {
  try {
    const tx = Transaction.fromBytes(Buffer.from((payment.payload as { transaction: string }).transaction, "base64"));
    return tx.transactionId?.toString();
  } catch { return undefined; }
}
export async function paymentStatus(txId: string): Promise<"SUCCESS" | "NOT_FOUND" | string> {
  const [acct, rest] = txId.split("@");
  const mirrorId = `${acct}-${rest.replace(".", "-")}`;
  const r = await fetch(`https://testnet.mirrornode.hedera.com/api/v1/transactions/${mirrorId}`);
  if (r.status === 404) return "NOT_FOUND";
  const j = (await r.json()) as { transactions?: { result: string }[] };
  return j.transactions?.[0]?.result ?? "NOT_FOUND";
}

export type PurchaseResult = {
  listing: string;
  accepted: boolean;
  checks: Check[];
  output?: { result: unknown; explanation: string };
  receipt?: ModelReceipt;
  quote?: MockQuote;
  settlementTx?: string;
  refusedBy: "none" | "seller_gate" | "buyer_recheck" | "ambiguous";
  status: "settled" | "refused" | "ambiguous";
  paymentTxId?: string;
  retried?: boolean;
};

export async function purchase(params: {
  listing: ResolvedListing; input: unknown; buyerAccountId: string; buyerKey: string;
  testDropFirstResponseMs?: number; // test only: abandon the first paid response to exercise the retry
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
  const txId = paymentTxId(payment);
  const send = (timeoutMs: number) => fetch(listing.endpoint, {
    method: "POST", headers: { "content-type": "application/json", "PAYMENT-SIGNATURE": encodeHeader(payment) }, body,
    signal: AbortSignal.timeout(timeoutMs),
  }).then((r) => r.json());
  type PaidResponse = {
    settled: boolean; evidence?: { ok: boolean; checks: Check[] }; receipt?: ModelReceipt; quote?: MockQuote;
    executedMethodHash?: string; sealedOutput?: Box; settlement?: { transaction?: string }; error?: string; reason?: string;
  };
  let res: PaidResponse;
  let retried = false;
  try {
    res = (await send(params.testDropFirstResponseMs ?? 90_000)) as PaidResponse;
  } catch (e) {
    // The response was lost after the signed payment left. Before doing anything else, ask
    // Hedera whether the transfer happened, then resend the same request (same session, same
    // signed transaction). The seller replays a settled session; a duplicate transfer is rejected.
    const before = txId ? await paymentStatus(txId).catch(() => "UNKNOWN") : "UNKNOWN";
    console.warn(`[purchase] response lost (${(e as Error).name}); payment ${txId} on chain: ${before}; retrying once`);
    retried = true;
    try {
      res = (await send(90_000)) as PaidResponse;
    } catch {
      return { listing: listing.name, accepted: false, checks: [], refusedBy: "ambiguous", status: "ambiguous", paymentTxId: txId, retried };
    }
  }
  if (!res.settled) {
    if (!res.evidence) {
      if (retried) return { listing: listing.name, accepted: false, checks: [], refusedBy: "ambiguous", status: "ambiguous", paymentTxId: txId, retried };
      throw new Error(`purchase failed: ${res.error} ${res.reason ?? ""}`);
    }
    return { listing: listing.name, accepted: false, checks: res.evidence.checks, receipt: res.receipt, quote: res.quote, refusedBy: "seller_gate", status: "refused", paymentTxId: txId, retried };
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
    status: "settled", paymentTxId: txId, retried,
  };
}
