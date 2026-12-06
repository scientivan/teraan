// Self-service listings. A seller signs a listing request (EIP-712) with their own wallet; the
// Teraan operator key, which holds the setter roles for listing records on teraan.eth, writes it
// to ENS together with the seller's address and signature, so anyone can check who authored a
// listing. The operator writes only what the seller signed, and only under a name that the same
// seller already owns or that is still free. ENSv2 setter roles here are scoped per record key,
// not per name, which is why sellers do not get write roles themselves (one seller could
// otherwise overwrite another's price).
//
// The verifier is a separate key and a separate step (autoVerify). It checks the records and the
// sealed-method reference, then signs and writes status and proof. It does not judge quality.
import { TopicMessageSubmitTransaction } from "@hashgraph/sdk";
import {
  createPublicClient, createWalletClient, encodeFunctionData, http, keccak256, parseAbi, recoverTypedDataAddress,
  toBytes, type Hex,
} from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { sepolia } from "viem/chains";
import { ENS_ROLES, HEDERA_TESTNET } from "../networks";
import { clientFor } from "../hedera/client";
import { sha256Hex } from "../harness/crypto";
import { LISTING_LABELS } from "../agent/market-labels";
import { PROOF_TYPES, dnsEncode, proofDomain, proofMessage, type ServiceKind } from "./listings";
import { DESCRIPTION_KEY, DESCRIPTION_LIMIT, LABEL_PATTERN, REQUEST_TYPES, requestDomain, TITLE_KEY, TITLE_LIMIT, type ListingRequest } from "./listing-request";
import { readListing, readText } from "./read";

export const RESOLVER = "0x294167d434Fd980d9520C974b274C1bf83bF9485" as Hex;
export const SERVICES: ServiceKind[] = ["stress_test", "exit_plan", "lp_range", "debt_repay"];
export const SELLER_KEYS = ["teraan.seller", "teraan.seller_sig", "teraan.sealed_ref", TITLE_KEY, DESCRIPTION_KEY] as const;
export const ROOT_LIST_KEY = "teraan.listings";

export type Sealed = { ephPub: string; box: unknown; methodHash: string };

const abi = parseAbi([
  "function setText(bytes name, string key, string value)",
  "function grantSetterRoles(bytes setter, address account) returns (bool)",
  "function multicall(bytes[] calls) returns (bytes[] results)",
  "function hasRoles(uint256 resource, uint256 roleBitmap, address account) view returns (bool)",
]);
const transport = http(process.env.SEPOLIA_RPC_URL || "https://ethereum-sepolia-rpc.publicnode.com");
const pub = createPublicClient({ chain: sepolia, transport });
const key = (n: string) => { const v = process.env[n]; if (!v) throw new Error(`Missing ${n}`); return ("0x" + v.replace(/^0x/, "")) as Hex; };
const setText = (name: string, k: string, v: string) => encodeFunctionData({ abi, functionName: "setText", args: [dnsEncode(name), k, v] });

function check(r: ListingRequest): string | null {
  if (typeof r.ensName !== "string" || !r.ensName.endsWith(".teraan.eth")) return "Use an ENS name under teraan.eth.";
  const label = r.ensName.slice(0, -".teraan.eth".length);
  if (!LABEL_PATTERN.test(label)) return "Enter an ENS label of 2 to 31 lowercase letters, numbers or hyphens.";
  if (LISTING_LABELS.includes(label)) return "That ENS name belongs to a built-in listing.";
  if (typeof r.name !== "string" || !r.name.trim() || r.name.length > TITLE_LIMIT) return `Enter a method name of 1 to ${TITLE_LIMIT} characters.`;
  if (typeof r.description !== "string" || !r.description.trim() || r.description.length > DESCRIPTION_LIMIT) return `Enter a description of 1 to ${DESCRIPTION_LIMIT} characters.`;
  if (!SERVICES.includes(r.service as ServiceKind)) return "unknown service";
  if (!/^\d+\.\d+\.\d+$/.test(r.version)) return "version must look like 1.0.0";
  if (!/^0x[0-9a-f]{64}$/.test(r.methodHash)) return "method hash must be a sha256 hex";
  const price = Number(r.price.match(/^([\d.]+) HBAR$/)?.[1]);
  if (!(price > 0 && price <= 2)) return "price must be between 0 and 2 HBAR, written like 0.3 HBAR";
  if (!/^0\.0\.\d+$/.test(r.payTo)) return "pay-to must be a Hedera account like 0.0.12345";
  const allowed = (process.env.GEMINI_MODELS || "gemini-3.1-flash-lite,gemini-3.5-flash-lite,gemini-3.6-flash").split(",").map((x) => x.trim());
  if (!r.model.split(",").every((x) => allowed.includes(x.trim()))) return `model must be one of ${allowed.join(", ")}`;
  try { JSON.parse(r.coverage); } catch { return "coverage must be JSON"; }
  if (!Number.isInteger(r.etaSec) || r.etaSec < 5 || r.etaSec > 120) return "answer time must be 5 to 120 seconds";
  return null;
}

async function ensureOperatorRoles(keys: readonly string[]) {
  const op = privateKeyToAccount(key("EVM_KEY"));
  const missing: string[] = [];
  for (const k of keys) {
    const has = await pub.readContract({ address: RESOLVER, abi, functionName: "hasRoles", args: [BigInt(keccak256(toBytes(k))), ENS_ROLES.SET_TEXT, op.address] }).catch(() => false);
    if (!has) missing.push(k);
  }
  if (!missing.length) return;
  const w = createWalletClient({ chain: sepolia, transport, account: op });
  const h = await w.writeContract({ address: RESOLVER, abi, functionName: "multicall", args: [missing.map((k) => encodeFunctionData({ abi, functionName: "grantSetterRoles", args: [setText("", k, ""), op.address] }))] });
  const receipt = await pub.waitForTransactionReceipt({ hash: h });
  if (receipt.status !== "success") throw new Error("Could not grant the ENS text record permissions.");
}

// Stores the sealed method (ciphertext only) on a public HCS topic and returns "hcs:<topic>:<seq>:<chunks>".
async function stash(sealed: Sealed): Promise<string> {
  const topic = process.env.SEALED_TOPIC_ID; if (!topic) throw new Error("Missing SEALED_TOPIC_ID");
  const body = JSON.stringify(sealed);
  if (body.length > 30_000) throw new Error("sealed method is too large (max about 20 KB of source)");
  const { client } = await clientFor("TERAAN");
  try {
    const tx = await new TopicMessageSubmitTransaction().setTopicId(topic).setMessage(body).setMaxChunks(40).execute(client);
    const r = await tx.getReceipt(client);
    const chunks = Math.ceil(Buffer.byteLength(body) / 1024);
    // A chunked submit returns the receipt of the first chunk; the rest follow in order.
    return `hcs:${topic}:${Number(r.topicSequenceNumber)}:${chunks}`;
  } finally { client.close(); }
}

export async function fetchSealed(ref: string): Promise<Sealed | null> {
  const m = ref.match(/^hcs:(0\.0\.\d+):(\d+):(\d+)$/);
  if (!m) return null;
  const [, topic, first, n] = m;
  const parts: string[] = [];
  for (let i = 0; i < Number(n); i++) {
    const r = await fetch(`${HEDERA_TESTNET.mirrorNode}/topics/${topic}/messages/${Number(first) + i}`, { cache: "force-cache" });
    if (!r.ok) return null;
    parts.push(Buffer.from(((await r.json()) as { message: string }).message, "base64").toString("utf8"));
  }
  try { return JSON.parse(parts.join("")) as Sealed; } catch { return null; }
}

const recent = new Map<string, number>();

export async function publishListing(req: ListingRequest, signature: Hex, sealed: Sealed) {
  const bad = check(req);
  if (bad) throw new Error(bad);
  if (sha256Hex(JSON.stringify(sealed)) !== req.sealedSha256) throw new Error("sealed method does not match the signed request");
  if (sealed.methodHash !== req.methodHash) throw new Error("method hash does not match the sealed method");
  const seller = await recoverTypedDataAddress({ domain: requestDomain, types: REQUEST_TYPES, primaryType: "ListingRequest", message: { ...req, etaSec: BigInt(req.etaSec) }, signature });
  const owner = await readText(req.ensName, "teraan.seller");
  if (owner && owner.toLowerCase() !== seller.toLowerCase()) throw new Error(`${req.ensName} belongs to another seller`);
  const last = recent.get(seller) ?? 0;
  if (Date.now() - last < 60_000) throw new Error("one publish per minute per seller");
  recent.set(seller, Date.now());

  await ensureOperatorRoles([...SELLER_KEYS, ROOT_LIST_KEY]);
  const ref = await stash(sealed);
  const base = process.env.TERAAN_PUBLIC_URL || "https://teraan.vercel.app";
  const label = req.ensName.split(".")[0];
  const values: Record<string, string> = {
    "agent-context": JSON.stringify({ service: req.service, summary: req.description, input: "see Teraan docs for the service schema", seller }),
    "agent-endpoint[x402]": `${base}/api/sellers/${label}`,
    [TITLE_KEY]: req.name, [DESCRIPTION_KEY]: req.description,
    "teraan.service": req.service, "teraan.version": req.version, "teraan.method_hash": req.methodHash,
    "teraan.model": req.model, "teraan.price": req.price, "teraan.pay_to": req.payTo, "teraan.coverage": req.coverage,
    "teraan.eta": String(req.etaSec), "teraan.seller": seller, "teraan.seller_sig": signature, "teraan.sealed_ref": ref,
  };
  const calls = Object.entries(values).map(([k, v]) => setText(req.ensName, k, v));
  const list = ((await readText("teraan.eth", ROOT_LIST_KEY)) ?? "").split(",").filter(Boolean);
  if (!list.includes(label)) calls.push(setText("teraan.eth", ROOT_LIST_KEY, [...list, label].join(",")));
  const w = createWalletClient({ chain: sepolia, transport, account: privateKeyToAccount(key("EVM_KEY")) });
  const hash = await w.writeContract({ address: RESOLVER, abi, functionName: "multicall", args: [calls] });
  const rc = await pub.waitForTransactionReceipt({ hash });
  if (rc.status !== "success") throw new Error(`listing write reverted ${hash}`);
  return { seller, tx: hash, sealedRef: ref, endpoint: values["agent-endpoint[x402]"] };
}

// Verifier step: checks, then signs status and proof with the verifier key.
export async function autoVerify(name: string) {
  const verifier = privateKeyToAccount(key("ENS_VERIFIER_KEY"));
  const l = await readListing(name, verifier.address, RESOLVER);
  if (!l.service) throw new Error(`${name} has no listing`);
  // Already verified with a valid proof over the current records: nothing to write.
  if (l.status === "active" && l.proofValid) return { status: "active", checks: [{ id: "already_verified", ok: true, detail: "proof matches the current records" }], tx: null as string | null };
  const ref = (await readText(name, "teraan.sealed_ref")) ?? "";
  const sellerSig = (await readText(name, "teraan.seller_sig")) ?? "";
  const seller = (await readText(name, "teraan.seller")) ?? "";
  const sealed = ref ? await fetchSealed(ref) : null;
  const acct = await fetch(`${HEDERA_TESTNET.mirrorNode}/accounts/${l.payTo}`).then((r) => r.ok).catch(() => false);
  const label = name.split(".")[0];
  const checks = [
    { id: "seller_signed", ok: /^0x[0-9a-f]{40}$/i.test(seller) && sellerSig.length > 10, detail: `seller ${seller}` },
    { id: "sealed_method_found", ok: !!sealed, detail: ref || "no sealed_ref" },
    { id: "method_hash_matches", ok: !!sealed && sealed.methodHash === l.methodHash, detail: l.methodHash },
    { id: "endpoint_is_teraan_gate", ok: l.endpoint.endsWith(`/api/sellers/${label}`), detail: l.endpoint },
    { id: "pay_to_exists", ok: acct, detail: l.payTo },
    { id: "price_within_cap", ok: Number(l.price.replace(/\s*HBAR/i, "")) <= 2, detail: l.price },
  ];
  const ok = checks.every((c) => c.ok);
  const status = ok ? "active" : "revoked";
  const proof = await createWalletClient({ chain: sepolia, transport, account: verifier }).signTypedData({ domain: proofDomain(RESOLVER), types: PROOF_TYPES, primaryType: "Listing", message: proofMessage({ ...l, status }) });
  const w = createWalletClient({ chain: sepolia, transport, account: verifier });
  const hash = await w.writeContract({ address: RESOLVER, abi, functionName: "multicall", args: [[setText(name, "teraan.status", status), setText(name, "teraan.proof", proof)]] });
  await pub.waitForTransactionReceipt({ hash });
  return { status, checks, tx: hash };
}
