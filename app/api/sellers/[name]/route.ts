// Step 2: x402 purchase with proof-gated settlement.
//   no PAYMENT-SIGNATURE header -> 402 with payment requirements built from the ENS listing
//   with header -> verify payment, run the sealed method, check evidence, then settle or refuse
// A refused purchase never calls /settle, so the buyer's signed transfer is never submitted.
import type { PaymentPayload, PaymentRequired } from "@x402/core/types";
import { openSession, runSealed } from "@/lib/harness/run";
import { verifyEvidence } from "@/lib/harness/verify";
import { decodeHeader, encodeHeader, requirementsFor, settle, verify } from "@/lib/x402/server";
import { isListing, listingFor, modelOverrideFor } from "@/lib/sellers/registry";
import type { Box } from "@/lib/harness/crypto";

export const maxDuration = 60;

type Body = { sessionId: string; buyerNonce: string; buyerPubKey: string; encryptedInput: Box };

export async function POST(request: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  if (!isListing(name)) return Response.json({ error: "unknown listing" }, { status: 404 });
  const listing = await listingFor(name);
  if (listing.status !== "active") return Response.json({ error: `listing status is ${listing.status}` }, { status: 410 });

  const accepts = await requirementsFor(listing.payTo, listing.price);
  const paymentRequired: PaymentRequired = {
    x402Version: 2, accepts,
    resource: { url: request.url, description: `${listing.name} ${listing.service} v${listing.version}`, mimeType: "application/json" },
  };
  const header = request.headers.get("PAYMENT-SIGNATURE");
  if (!header) {
    return Response.json(paymentRequired, { status: 402, headers: { "PAYMENT-REQUIRED": encodeHeader(paymentRequired) } });
  }

  const payment = decodeHeader<PaymentPayload>(header);
  const req = accepts[0];
  const verified = await verify(payment, req);
  if (!verified.isValid) return Response.json({ error: "payment invalid", reason: verified.invalidReason }, { status: 402 });

  const body = (await request.json()) as Body;
  const quote = await openSession(body.sessionId, body.buyerNonce);
  const { output } = await runSealed({
    listing: name, promisedModel: listing.model, sessionId: body.sessionId,
    buyerPubKey: body.buyerPubKey, encryptedInput: body.encryptedInput, modelOverride: modelOverrideFor(listing),
  });
  const evidence = await verifyEvidence({
    quote, buyerNonce: body.buyerNonce, executedMethodHash: output.executedMethodHash, receipt: output.receipt,
    ens: { methodHash: listing.methodHash, model: listing.model, status: listing.status, proofValid: listing.proofValid },
  });
  const listingRef = { name: listing.name, version: listing.version, methodHash: listing.methodHash, model: listing.model, price: listing.price, payTo: listing.payTo };

  if (!evidence.ok) {
    // Refuse: no settlement, no output. The buyer keeps its money.
    return Response.json({ settled: false, listing: listingRef, quote, evidence, receipt: output.receipt, executedMethodHash: output.executedMethodHash }, { status: 409 });
  }
  const settlement = await settle(payment, req);
  if (!settlement.success) return Response.json({ settled: false, error: "settlement failed", reason: settlement.errorReason, evidence }, { status: 502 });
  return Response.json(
    { settled: true, listing: listingRef, quote, evidence, receipt: output.receipt, executedMethodHash: output.executedMethodHash, sealedOutput: output.sealedOutput, outputSha256: output.outputSha256, settlement },
    { headers: { "PAYMENT-RESPONSE": encodeHeader(settlement) } },
  );
}
