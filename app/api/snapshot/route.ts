// Public portfolio snapshot for the UI: balances, LP position, quotes on both chains, and the
// Morpho loan. Without query parameters it reads the demo wallets; with ?hedera=&uni=&tokenId=
// (and optional &loan=) it reads a connected wallet.
import { isAddress, type Hex } from "viem";
import { connection } from "next/server";
import { takeSnapshot } from "@/lib/agent/snapshot";
import { demoOwner } from "@/lib/agent/decide";
import { exposureNow } from "@/lib/agent/policy";
import { BORROWER, debtOf, MORPHO } from "@/lib/uniswap/morpho";

export async function GET(request: Request) {
  await connection(); // always read live chain data at request time, never prerender
  const q = new URL(request.url).searchParams;
  const custom = isAddress(q.get("hedera") ?? "") && isAddress(q.get("uni") ?? "") && /^\d+$/.test(q.get("tokenId") ?? "");
  const o = custom ? { hederaEvm: q.get("hedera") as Hex, uniWallet: q.get("uni") as Hex, tokenId: BigInt(q.get("tokenId")!) } : demoOwner();
  const loanWallet = (isAddress(q.get("loan") ?? "") ? q.get("loan") : custom ? null : BORROWER) as Hex | null;
  const [s, loan] = await Promise.all([
    takeSnapshot({ buyerEvm: o.hederaEvm, uniWallet: o.uniWallet, tokenId: o.tokenId }),
    loanWallet ? debtOf(loanWallet).catch(() => null) : Promise.resolve(null),
  ]);
  return Response.json({
    snapshot: s, exposureNow: exposureNow(s), wallet: custom ? "connected" : "demo",
    loan: loan && loanWallet ? { borrower: loanWallet, morpho: MORPHO, debtUsdc: Number(loan.debtUsdc) / 1e6, collateralWeth: Number(loan.collateralWeth) / 1e18 } : null,
  });
}
