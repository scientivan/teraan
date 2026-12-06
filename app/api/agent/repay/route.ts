// Plans a loan repayment on Morpho (Unichain Sepolia): buy repay.teraan.eth, then the wallet
// re-checks the swap size.
import { planRepay } from "@/lib/agent/repay";
import { signPlan } from "@/lib/agent/seal";
import { sseResponse } from "@/lib/agent/sse";
import { isAddress, type Hex } from "viem";
import { payerFrom } from "@/lib/wallet/payer";
import type { FeeAuth } from "@/lib/wallet/fee";

export const maxDuration = 300;

export async function POST(request: Request) {
  const origin = new URL(request.url).origin;
  const { mandateRevision, borrower, feeAuth, maxPriceHbar } = (await request.json().catch(() => ({}))) as { mandateRevision?: number; borrower?: string; feeAuth?: FeeAuth; maxPriceHbar?: number };
  return sseResponse(async (send) => {
    const plan = await planRepay({ payer: await payerFrom(feeAuth), maxPriceHbar: typeof maxPriceHbar === "number" ? maxPriceHbar : undefined, borrower: borrower && isAddress(borrower) ? (borrower as Hex) : undefined, baseUrl: origin, emit: (e) => send("step", e) });
    // The mandate revision is signed into the plan, so a plan made under an older mandate cannot
    // be executed after the user edits or ends the mandate.
    send("plan", signPlan({ ...plan, mandateRevision: Number(mandateRevision) || 0 }));
  });
}
