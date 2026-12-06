// Runs one agent decision and streams every step as Server-Sent Events.
// Final event "decision" carries the signed decision that /api/agent/execute accepts.
import { decide } from "@/lib/agent/decide";
import { DEFAULT_MANDATE } from "@/lib/agent/reasoner";
import { signDecision } from "@/lib/agent/seal";
import type { Mandate } from "@/lib/agent/types";
import { isAddress, type Hex } from "viem";

export const maxDuration = 300;

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as { mandate?: Mandate; owner?: { hederaEvm: string; uniWallet: string; tokenId: string } };
  // A connected wallet: decide on the user's own portfolio. Otherwise the demo wallets.
  const o = body.owner;
  const owner = o && isAddress(o.hederaEvm) && isAddress(o.uniWallet) && /^\d+$/.test(o.tokenId) ? { hederaEvm: o.hederaEvm as Hex, uniWallet: o.uniWallet as Hex, tokenId: BigInt(o.tokenId) } : undefined;
  const mandate = body.mandate ?? DEFAULT_MANDATE;
  const origin = new URL(request.url).origin;
  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: string, data: unknown) => controller.enqueue(new TextEncoder().encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
      try {
        // Seller endpoints live in this same app; call them on this origin.
        const d = await decide({ mandate, owner, baseUrl: origin, emit: (e) => send("step", e) });
        send("decision", signDecision(d));
      } catch (e) {
        send("error", { message: String(e).slice(0, 300) });
      } finally {
        controller.close();
      }
    },
  });
  return new Response(stream, { headers: { "content-type": "text/event-stream", "cache-control": "no-cache, no-transform" } });
}
