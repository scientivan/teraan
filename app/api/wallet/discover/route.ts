// What a connected wallet holds: Hedera account and USDC, Uniswap positions, Morpho loan.
import { isAddress, type Hex } from "viem";
import { discover } from "@/lib/wallet/discover";

export async function POST(request: Request) {
  const { addresses } = (await request.json().catch(() => ({}))) as { addresses?: string[] };
  const list = (addresses ?? []).filter((a) => isAddress(a)) as Hex[];
  if (!list.length) return Response.json({ error: "no valid address" }, { status: 400 });
  return Response.json(await discover(list));
}
