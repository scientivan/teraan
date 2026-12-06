// x402 purchase with proof-gated settlement. The logic lives in lib/sellers/handler.ts.
// TEE_MODE=cvm: this route only forwards to the harness inside the Phala CVM, adding the seller's
// method sealed to the CVM key. Gating and settlement then happen inside the TEE, not here.
import { purchaseHandler, type PurchaseBody } from "@/lib/sellers/handler";
import { cvmEnabled, forwardToCvm, sealedForCvm } from "@/lib/sellers/cvm";

export const maxDuration = 60;

export async function POST(request: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  const body = (await request.json()) as PurchaseBody;
  const header = request.headers.get("PAYMENT-SIGNATURE");
  if (cvmEnabled()) return forwardToCvm(`/sellers/${name}`, { ...body, sealedMethod: await sealedForCvm(name) }, header);
  const r = await purchaseHandler(name, request.url, header, body);
  return Response.json(r.json, { status: r.status, headers: r.headers });
}
