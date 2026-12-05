// Shared ENS record layout for Teraan listings.
// Listing records are written by the operator. Status and proof are written only by the verifier.

export const ROOT_NAME = "teraan.eth";

export const LISTING_KEYS = [
  "agent-context", // ENSIP-26: what this service does, as JSON
  "agent-endpoint[x402]", // ENSIP-26 endpoint record; protocol label "x402" (paid HTTP call)
  "teraan.service",
  "teraan.version",
  "teraan.method_hash",
  "teraan.model",
  "teraan.price",
  "teraan.pay_to",
  "teraan.coverage",
  "teraan.eta",
] as const;

export const VERIFIER_KEYS = ["teraan.status", "teraan.proof"] as const;

export type ServiceKind = "stress_test" | "exit_plan" | "lp_range" | "debt_repay";

export type Listing = {
  name: string;
  service: ServiceKind;
  version: string;
  methodHash: string;
  model: string;
  price: string; // e.g. "0.3 HBAR"
  payTo: string; // Hedera account ID of the seller
  coverage: { chains: string[]; assets: string[]; scenarios: string[] };
  etaSec: number;
  endpoint: string;
  context: string;
  status: "active" | "revoked";
  proof: string;
};

// EIP-712 typed data the verifier signs. The buyer recomputes it from the records it reads,
// so a listing record changed after verification no longer matches the proof.
export const PROOF_TYPES = {
  Listing: [
    { name: "name", type: "string" },
    { name: "version", type: "string" },
    { name: "endpoint", type: "string" },
    { name: "methodHash", type: "string" },
    { name: "model", type: "string" },
    { name: "price", type: "string" },
    { name: "payTo", type: "string" },
    { name: "status", type: "string" },
  ],
} as const;

export function proofDomain(resolver: `0x${string}`) {
  return { name: "Teraan Verifier", version: "1", chainId: 11155111, verifyingContract: resolver } as const;
}

export function proofMessage(l: Pick<Listing, "name" | "version" | "endpoint" | "methodHash" | "model" | "price" | "payTo" | "status">) {
  return {
    name: l.name, version: l.version, endpoint: l.endpoint, methodHash: l.methodHash,
    model: l.model, price: l.price, payTo: l.payTo, status: l.status,
  };
}

// DNS wire-format encoding used by ENSv2 resolver setters (e.g. "a.teraan.eth").
export function dnsEncode(name: string): `0x${string}` {
  const bytes: number[] = [];
  for (const label of name.split(".")) {
    const enc = new TextEncoder().encode(label);
    if (enc.length > 63) throw new Error(`label too long: ${label}`);
    bytes.push(enc.length, ...enc);
  }
  bytes.push(0);
  return `0x${Buffer.from(bytes).toString("hex")}`;
}
