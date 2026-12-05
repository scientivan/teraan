// Step 1: the buyer asks for a harness session and gets an attestation quote whose report_data
// binds the session public key to the buyer's nonce. TEE_MODE=cvm forwards to the Phala CVM.
import { sessionHandler } from "@/lib/sellers/handler";
import { cvmEnabled, forwardToCvm } from "@/lib/sellers/cvm";

export async function POST(request: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  const body = (await request.json()) as { buyerNonce?: string };
  if (cvmEnabled()) return forwardToCvm(`/sellers/${name}/session`, body, null);
  const r = await sessionHandler(name, body);
  return Response.json(r.json, { status: r.status });
}
