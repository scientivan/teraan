// Plans a loan repayment: buy repay.teraan.eth, then the wallet re-checks the swap size.
import { planRepay } from "@/lib/agent/repay";
import { signPlan } from "@/lib/agent/seal";
import { sseResponse } from "@/lib/agent/sse";

export const maxDuration = 300;

export async function POST(request: Request) {
  const origin = new URL(request.url).origin;
  const { debtUsdc } = (await request.json().catch(() => ({}))) as { debtUsdc?: number };
  const statedDebtUsdc = Math.min(Math.max(Number(debtUsdc) || 1, 0.1), 5); // small testnet amounts only
  return sseResponse(async (send) => {
    const plan = await planRepay({ statedDebtUsdc, baseUrl: origin, emit: (e) => send("step", e) });
    send("plan", signPlan(plan));
  });
}
