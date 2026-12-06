// Reads Teraan listings from ENSv2 Sepolia at runtime through the Universal Resolver.
// Nothing about a listing is hard-coded: the name is the only input.
import { createPublicClient, http, recoverTypedDataAddress, type Hex } from "viem";
import { sepolia } from "viem/chains";
import { normalize } from "viem/ens";
import { ENS_SEPOLIA } from "../networks";
import { LISTING_KEYS, PROOF_TYPES, VERIFIER_KEYS, proofDomain, proofMessage, type Listing } from "./listings";

import { TITLE_KEY, DESCRIPTION_KEY } from "./listing-request";

const client = createPublicClient({
  chain: sepolia,
  transport: http(process.env.SEPOLIA_RPC_URL || "https://ethereum-sepolia-rpc.publicnode.com"),
});

export async function readText(name: string, key: string): Promise<string | null> {
  return client.getEnsText({ name: normalize(name), key, universalResolverAddress: ENS_SEPOLIA.universalResolver });
}

export async function readResolver(name: string): Promise<Hex | null> {
  return client.getEnsResolver({ name: normalize(name), universalResolverAddress: ENS_SEPOLIA.universalResolver });
}

export type ResolvedListing = Listing & {
  resolver: Hex;
  proofSigner: Hex | null;
  proofValid: boolean;
  readAt: string;
};

// resolverHint is the resolver of the parent name; the verifier's EIP-712 domain is bound to it.
export async function readListing(name: string, expectedVerifier: Hex, resolverHint?: Hex): Promise<ResolvedListing> {
  const keys = [...LISTING_KEYS, ...VERIFIER_KEYS];
  const values = await Promise.all(keys.map((k) => readText(name, k)));
  const r = Object.fromEntries(keys.map((k, i) => [k, values[i] ?? ""])) as Record<(typeof keys)[number], string>;
  const resolver = resolverHint ?? (await readResolver(name)) ?? ("0x" as Hex);

  const listing: Listing = {
    name,
    service: r["teraan.service"] as Listing["service"],
    version: r["teraan.version"],
    methodHash: r["teraan.method_hash"],
    model: r["teraan.model"],
    price: r["teraan.price"],
    payTo: r["teraan.pay_to"],
    coverage: r["teraan.coverage"] ? JSON.parse(r["teraan.coverage"]) : { chains: [], assets: [], scenarios: [] },
    etaSec: Number(r["teraan.eta"] || 0),
    endpoint: r["agent-endpoint[x402]"],
    context: r["agent-context"],
    status: (r["teraan.status"] || "revoked") as Listing["status"],
    proof: r["teraan.proof"],
  };

  let proofSigner: Hex | null = null;
  try {
    proofSigner = await recoverTypedDataAddress({
      domain: proofDomain(resolver), types: PROOF_TYPES, primaryType: "Listing",
      message: proofMessage(listing), signature: listing.proof as Hex,
    });
  } catch {
    proofSigner = null;
  }
  const proofValid = !!proofSigner && proofSigner.toLowerCase() === expectedVerifier.toLowerCase();
  return { ...listing, resolver, proofSigner, proofValid, readAt: new Date().toISOString() };
}

// Public catalog metadata is separate from the records used to make purchase decisions.
export async function readCatalogMetadata(name: string) {
  const [seller, title, description] = await Promise.all([
    readText(name, "teraan.seller"),
    readText(name, TITLE_KEY),
    readText(name, DESCRIPTION_KEY),
  ]);
  return { seller, title, description };
}

export type CatalogListing = ResolvedListing & Awaited<ReturnType<typeof readCatalogMetadata>>;
