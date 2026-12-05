// Plans an LP range reset: buy lprange.teraan.eth, then the wallet re-checks the answer.
import { planRerange } from "@/lib/agent/rerange";
import { signPlan } from "@/lib/agent/seal";
import { sseResponse } from "@/lib/agent/sse";

export const maxDuration = 300;

export async function POST(request: Request) {
  const origin = new URL(request.url).origin;
  return sseResponse(async (send) => {
    const plan = await planRerange({ baseUrl: origin, emit: (e) => send("step", e) });
    send("plan", signPlan(plan));
  });
}
