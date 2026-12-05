// Seller endpoints read their own listing from ENS on every request, so the price, payee,
// method hash, and model they enforce are the ones the buyer can see on-chain.
import type { Hex } from "viem";
import { readListing, type ResolvedListing } from "../ens/read";

export const ENS_RESOLVER = "0x294167d434Fd980d9520C974b274C1bf83bF9485" as Hex;

export const LISTING_NAMES = ["stress-a", "stress-b", "exit", "lprange", "repay"];
export function isListing(label: string) {
  return LISTING_NAMES.includes(label);
}

export async function listingFor(label: string): Promise<ResolvedListing> {
  const verifier = process.env.ENS_VERIFIER_WALLET as Hex;
  if (!verifier) throw new Error("Missing ENS_VERIFIER_WALLET");
  return readListing(`${label}.teraan.eth`, verifier, ENS_RESOLVER);
}

// Staged dishonesty for the demo: SELLER_B_MODEL_OVERRIDE makes Seller B's listings answer with a
// different model than the one published on ENS. The buyer's model_version check must catch it.
export function modelOverrideFor(listing: ResolvedListing): string | undefined {
  const sellerB = process.env.SELLER_B_ACCOUNT_ID || "0.0.11749802";
  return listing.payTo === sellerB ? process.env.SELLER_B_MODEL_OVERRIDE || undefined : undefined;
}
