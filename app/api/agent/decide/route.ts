// Runs one agent decision and streams every step as Server-Sent Events.
// Final event "decision" carries the signed decision that /api/agent/execute accepts.
import { decide } from "@/lib/agent/decide";
import { DEFAULT_MANDATE } from "@/lib/agent/reasoner";
import { signDecision } from "@/lib/agent/seal";
import type { Mandate } from "@/lib/agent/types";
import { isAddress, type Hex } from "viem";
import { checkAuth, feePayer, type FeeAuth } from "@/lib/wallet/fee";

// The cheapest verified listing costs 0.2 HBAR; keep a little for network fees.
const MIN_FEE_HBAR = 0.25;

export const maxDuration = 300;

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as { feeAuth?: FeeAuth; mandate?: Mandate; owner?: { hederaEvm: string; uniWallet: string; tokenId: string } };
  // A connected wallet: decide on the user's own portfolio. Otherwise the demo wallets.
  // Accounts named in the mandate win over the browser's choice.
  const ma = body.mandate?.limits?.accounts;
  const o = ma?.hederaEvm && ma.uniWallet && ma.tokenId ? { hederaEvm: ma.hederaEvm, uniWallet: ma.uniWallet, tokenId: ma.tokenId } : body.owner;
  const owner = o && isAddress(o.hederaEvm) && isAddress(o.uniWallet) && /^\d+$/.test(o.tokenId) ? { hederaEvm: o.hederaEvm as Hex, uniWallet: o.uniWallet as Hex, tokenId: BigInt(o.tokenId) } : undefined;
  const mandate = body.mandate ?? DEFAULT_MANDATE;
  const origin = new URL(request.url).origin;
  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: string, data: unknown) => controller.enqueue(new TextEncoder().encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
      try {
        // Seller endpoints live in this same app; call them on this origin.
        // A signed fee authorisation: answers are paid from the user's own fee account.
        const auth = await checkAuth(body.feeAuth);
        const funded = auth ? await feePayer(auth).catch(() => null) : null;
        // A fee account too small for even the cheapest answer would silently zero the budget.
        // Then the run pays from Teraan's testnet buyer account instead, and the log says why.
        const fp = funded && funded.balanceHbar >= MIN_FEE_HBAR ? funded : null;
        if (auth && !fp) send("step", { at: new Date().toISOString(), phase: "budget", message: `Your fee account holds ${funded ? funded.balanceHbar.toFixed(2) : "no"} HBAR, less than one answer costs, so this run pays from Teraan's testnet buyer account. Fund it from the wallet menu to pay with your own HBAR.` });
        const payer = fp ? { accountId: fp.accountId, key: fp.key, label: `your fee account, funded from ${auth!.owner.slice(0, 6)}…${auth!.owner.slice(-4)} (${fp.balanceHbar.toFixed(2)} HBAR)` } : undefined;
        if (fp && fp.balanceHbar < mandate.serviceBudget.perSessionHbar) mandate.serviceBudget.perSessionHbar = Math.max(0, fp.balanceHbar - 0.05);
        const d = await decide({ mandate, owner, payer, baseUrl: origin, emit: (e) => send("step", e) });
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
