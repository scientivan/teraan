// Executes an approved decision in stages (Uniswap, recompute, SaucerSwap), streaming each step.
import { execute } from "@/lib/agent/execute";
import { checkDecision } from "@/lib/agent/seal";
import type { Decision } from "@/lib/agent/types";

export const maxDuration = 300;

export async function POST(request: Request) {
  const { decision, mac, approvedRevision, passcode } = (await request.json()) as { decision: Decision; mac: string; approvedRevision: number; passcode?: string };
  // Execution moves real testnet funds, so the public deployment asks for a demo passcode.
  // Deciding stays open to anyone. Without DEMO_PASSCODE set (local dev) no passcode is needed.
  const required = process.env.DEMO_PASSCODE;
  if (required && passcode !== required) return Response.json({ error: "wrong or missing demo passcode" }, { status: 401 });
  if (!decision || !checkDecision(decision, mac)) return Response.json({ error: "decision was not produced by this server" }, { status: 400 });
  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: string, data: unknown) => controller.enqueue(new TextEncoder().encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
      try {
        const x = await execute(decision, { approvedRevision, approvedAt: new Date().toISOString() }, (e) => send("step", e));
        send("execution", x);
      } catch (e) {
        send("error", { message: String(e).slice(0, 300) });
      } finally {
        controller.close();
      }
    },
  });
  return new Response(stream, { headers: { "content-type": "text/event-stream", "cache-control": "no-cache, no-transform" } });
}
