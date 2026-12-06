// Plans an LP range reset: buy lprange.teraan.eth, then the wallet re-checks the answer.
import { planRerange } from "@/lib/agent/rerange";
import { signPlan } from "@/lib/agent/seal";
import { sseResponse } from "@/lib/agent/sse";
import { isAddress, type Hex } from "viem";
import { payerFrom } from "@/lib/wallet/payer";
import type { FeeAuth } from "@/lib/wallet/fee";

export const maxDuration = 300;

export async function POST(request: Request) {
  const origin = new URL(request.url).origin;
  const { mandateRevision, owner, skipTokenId, feeAuth, maxPriceHbar } = (await request.json().catch(() => ({}))) as { mandateRevision?: number; owner?: string; skipTokenId?: string; feeAuth?: FeeAuth; maxPriceHbar?: number };
  // A connected wallet resets one of its own positions, never the one the exposure goal uses.
  const o = owner && isAddress(owner) ? (owner as Hex) : undefined;
  return sseResponse(async (send) => {
    const plan = await planRerange({ payer: await payerFrom(feeAuth), maxPriceHbar: typeof maxPriceHbar === "number" ? maxPriceHbar : undefined, owner: o, skipTokenId: o && /^\d+$/.test(skipTokenId ?? "") ? BigInt(skipTokenId!) : undefined, baseUrl: origin, emit: (e) => send("step", e) });
    // The mandate revision is signed into the plan, so a plan made under an older mandate cannot
    // be executed after the user edits or ends the mandate.
    send("plan", signPlan({ ...plan, mandateRevision: Number(mandateRevision) || 0 }));
  });
}
