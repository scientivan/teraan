// Seller self-service: a listing request signed by the seller's wallet, plus the method sealed to
// the CVM key. The operator writes it to ENS (lib/ens/publish.ts).
import { publishListing, type Sealed } from "@/lib/ens/publish";
import type { ListingRequest } from "@/lib/ens/listing-request";
import type { Hex } from "viem";

export const maxDuration = 120;

export async function POST(request: Request) {
  const { req, signature, sealed } = (await request.json().catch(() => ({}))) as { req?: ListingRequest; signature?: Hex; sealed?: Sealed };
  if (!req || !signature || !sealed) return Response.json({ error: "req, signature and sealed are required" }, { status: 400 });
  try { return Response.json(await publishListing(req, signature, sealed)); }
  catch (e) { return Response.json({ error: String((e as Error).message ?? e).slice(0, 300) }, { status: 400 }); }
}
