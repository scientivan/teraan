// Live market: every listing resolved from ENS at request time (no cached or hard-coded values).
import { readCatalogMetadata } from "@/lib/ens/read";
import { resolveMarket } from "@/lib/agent/market";

import { connection } from "next/server";

export async function GET() {
  await connection(); // always read live chain data at request time, never prerender
  const resolved = await resolveMarket();
  if (!resolved.length) return Response.json({ error: "ENS listings are unavailable." }, { status: 503 });
  const listings = await Promise.all(resolved.map(async (listing) => ({
    ...listing,
    ...await readCatalogMetadata(listing.name),
  })));
  return Response.json({ resolvedAt: new Date().toISOString(), listings });
}
