// Current ETH price from the Uniswap pool, recorded as the mandate's baseline when it is confirmed.
import { connection } from "next/server";
import { poolState } from "@/lib/uniswap/unichain";

export async function GET() {
  await connection();
  const s = await poolState();
  return Response.json({ usdcPerEth: s.usdcPerEth, at: new Date().toISOString() });
}
