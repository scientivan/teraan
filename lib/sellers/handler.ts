// Seller endpoint logic, shared by the Next.js routes (local harness) and the Phala CVM service
// (tee/harness/server.ts). Both run exactly this code, so the gate is the same wherever it runs.
//   session:  open a harness session bound to the buyer's nonce, return the attestation quote
//   purchase: no PAYMENT-SIGNATURE -> 402 built from the ENS listing
//             with signature -> verify payment, run the sealed method, check evidence,
//             settle only if every check passes
// Idempotency: a settled session returns the stored response on a repeat request and never
// settles twice. This lets a buyer retry after a timeout without paying again.
import { randomUUID } from "node:crypto";
import type { PaymentPayload, PaymentRequired } from "@x402/core/types";
import { openSession, runSealed, type SealedForCvm } from "../harness/run";
import { verifyEvidence } from "../harness/verify";
import { decodeHeader, encodeHeader, requirementsFor, settle, verify } from "../x402/server";
import { isListing, listingFor, modelOverrideFor } from "./registry";
import type { Box } from "../harness/crypto";

export type HandlerResult = { status: number; json: unknown; headers?: Record<string, string> };
export type PurchaseBody = { sessionId: string; buyerNonce: string; buyerPubKey: string; encryptedInput: Box; sealedMethod?: SealedForCvm };

const settled = new Map<string, HandlerResult>(); // sessionId -> settled response (per process)
const inFlight = new Map<string, Promise<HandlerResult>>(); // sessionId -> running purchase

export async function sessionHandler(name: string, body: { buyerNonce?: string }): Promise<HandlerResult> {
  if (!(await isListing(name))) return { status: 404, json: { error: "unknown listing" } };
  const { buyerNonce } = body;
  if (!buyerNonce || !/^0x[0-9a-f]{64}$/i.test(buyerNonce)) return { status: 400, json: { error: "buyerNonce must be 32 bytes hex" } };
  const sessionId = randomUUID();
  return { status: 200, json: { sessionId, quote: await openSession(sessionId, buyerNonce) } };
}

export async function purchaseHandler(name: string, url: string, paymentHeader: string | null, body: PurchaseBody): Promise<HandlerResult> {
  if (!(await isListing(name))) return { status: 404, json: { error: "unknown listing" } };
  const listing = await listingFor(name);
  if (listing.status !== "active") return { status: 410, json: { error: `listing status is ${listing.status}` } };

  const accepts = await requirementsFor(listing.payTo, listing.price);
  const paymentRequired: PaymentRequired = {
    x402Version: 2, accepts,
    resource: { url, description: `${listing.name} ${listing.service} v${listing.version}`, mimeType: "application/json" },
  };
  if (!paymentHeader) return { status: 402, json: paymentRequired, headers: { "PAYMENT-REQUIRED": encodeHeader(paymentRequired) } };

  // Retry of a session that already settled: return the same answer, settle nothing.
  const done = settled.get(body.sessionId);
  if (done) return { ...done, json: { ...(done.json as object), replayed: true } };
  const running = inFlight.get(body.sessionId);
  if (running) return running;

  const p = (async (): Promise<HandlerResult> => {
    const payment = decodeHeader<PaymentPayload>(paymentHeader);
    const req = accepts[0];
    const verified = await verify(payment, req);
    if (!verified.isValid) return { status: 402, json: { error: "payment invalid", reason: verified.invalidReason } };

    const quote = await openSession(body.sessionId, body.buyerNonce);
    const { output } = await runSealed({
      listing: name, promisedModel: listing.model, sessionId: body.sessionId, sealedMethod: body.sealedMethod,
      buyerPubKey: body.buyerPubKey, encryptedInput: body.encryptedInput, modelOverride: modelOverrideFor(listing),
    });
    const evidence = await verifyEvidence({
      quote, buyerNonce: body.buyerNonce, executedMethodHash: output.executedMethodHash, receipt: output.receipt,
      ens: { methodHash: listing.methodHash, model: listing.model, status: listing.status, proofValid: listing.proofValid },
      selfCheck: true,
    });
    const listingRef = { name: listing.name, version: listing.version, methodHash: listing.methodHash, model: listing.model, price: listing.price, payTo: listing.payTo };

    if (!evidence.ok) {
      // Refuse: no settlement, no output. The buyer keeps its money.
      return { status: 409, json: { settled: false, listing: listingRef, quote, evidence, receipt: output.receipt, executedMethodHash: output.executedMethodHash } };
    }
    const settlement = await settle(payment, req);
    if (!settlement.success) return { status: 502, json: { settled: false, error: "settlement failed", reason: settlement.errorReason, evidence } };
    const r: HandlerResult = {
      status: 200,
      json: { settled: true, listing: listingRef, quote, evidence, receipt: output.receipt, executedMethodHash: output.executedMethodHash, sealedOutput: output.sealedOutput, outputSha256: output.outputSha256, settlement },
      headers: { "PAYMENT-RESPONSE": encodeHeader(settlement) },
    };
    settled.set(body.sessionId, r);
    return r;
  })();
  inFlight.set(body.sessionId, p);
  try { return await p; } finally { inFlight.delete(body.sessionId); }
}
