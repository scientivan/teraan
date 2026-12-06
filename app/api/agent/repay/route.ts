// Plans a loan repayment on Morpho (Unichain Sepolia): buy repay.teraan.eth, then the wallet
// re-checks the swap size.
import { planRepay } from "@/lib/agent/repay";
import { signPlan } from "@/lib/agent/seal";
import { sseResponse } from "@/lib/agent/sse";

export const maxDuration = 300;

export async function POST(request: Request) {
  const origin = new URL(request.url).origin;
  const { mandateRevision } = (await request.json().catch(() => ({}))) as { mandateRevision?: number };
  return sseResponse(async (send) => {
    const plan = await planRepay({ baseUrl: origin, emit: (e) => send("step", e) });
    // The mandate revision is signed into the plan, so a plan made under an older mandate cannot
    // be executed after the user edits or ends the mandate.
    send("plan", signPlan({ ...plan, mandateRevision: Number(mandateRevision) || 0 }));
  });
}
