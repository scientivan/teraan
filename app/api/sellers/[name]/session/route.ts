// Step 1: the buyer asks for a harness session and gets a (mock) attestation quote whose
// report_data binds the session public key to the buyer's nonce.
import { randomUUID } from "node:crypto";
import { openSession } from "@/lib/harness/run";
import { isListing } from "@/lib/sellers/registry";

export async function POST(request: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  if (!isListing(name)) return Response.json({ error: "unknown listing" }, { status: 404 });
  const { buyerNonce } = (await request.json()) as { buyerNonce?: string };
  if (!buyerNonce || !/^0x[0-9a-f]{64}$/i.test(buyerNonce)) return Response.json({ error: "buyerNonce must be 32 bytes hex" }, { status: 400 });
  const sessionId = randomUUID();
  return Response.json({ sessionId, quote: await openSession(sessionId, buyerNonce) });
}
