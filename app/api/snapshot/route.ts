// Public portfolio snapshot for the UI: balances, LP position, and quotes on both chains.
import type { Hex } from "viem";
import { takeSnapshot } from "@/lib/agent/snapshot";
import { demoTokenId } from "@/lib/agent/decide";
import { exposureNow } from "@/lib/agent/policy";

import { connection } from "next/server";

export async function GET() {
  await connection(); // always read live chain data at request time, never prerender
  const s = await takeSnapshot({ buyerEvm: process.env.BUYER_WALLET as Hex, uniWallet: process.env.EVM_WALLET as Hex, tokenId: demoTokenId() });
  return Response.json({ snapshot: s, exposureNow: exposureNow(s) });
}
