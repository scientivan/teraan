// Live market: every listing resolved from ENS at request time (no cached or hard-coded values).
import { resolveMarket } from "@/lib/agent/market";

import { connection } from "next/server";

export async function GET() {
  await connection(); // always read live chain data at request time, never prerender
  const listings = await resolveMarket();
  return Response.json({ resolvedAt: new Date().toISOString(), listings });
}
