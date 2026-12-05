// Publishes the Teraan catalog to ENSv2 Sepolia and sets up split permissions.
//  1. Operator grants itself setter roles for listing keys only.
//  2. Operator grants the verifier setter roles for teraan.status and teraan.proof only.
//  3. Operator writes listing records. Verifier signs each listing (EIP-712) and writes status + proof.
//  4. Negative test: the operator tries to write teraan.status and must revert.
// Rerunnable: role grants are skipped when already held, records are overwritten.
import { readFileSync, writeFileSync } from "node:fs";
import {
  createPublicClient, createWalletClient, encodeFunctionData, http, keccak256, parseAbi,
  toBytes, type Hex,
} from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { sepolia } from "viem/chains";
import { ENS_ROLES } from "../../lib/networks";
import { LISTING_KEYS, PROOF_TYPES, VERIFIER_KEYS, dnsEncode, proofDomain, proofMessage } from "../../lib/ens/listings";
import { hexKey, opt } from "../env";
import { catalog } from "./catalog";

const OUT = "deployments/sepolia-ens.json";
const state = JSON.parse(readFileSync(OUT, "utf8"));
const resolver = state.resolver as Hex;

const resolverAbi = parseAbi([
  "function setText(bytes name, string key, string value)",
  "function grantSetterRoles(bytes setter, address account) returns (bool)",
  "function multicall(bytes[] calls) returns (bytes[] results)",
  "function hasRoles(uint256 resource, uint256 roleBitmap, address account) view returns (bool)",
]);

const transport = http(opt("SEPOLIA_RPC_URL", "https://ethereum-sepolia-rpc.publicnode.com"));
const pub = createPublicClient({ chain: sepolia, transport });
const operator = privateKeyToAccount(hexKey("EVM_KEY"));
const verifier = privateKeyToAccount(hexKey("ENS_VERIFIER_KEY"));
const asOperator = createWalletClient({ chain: sepolia, transport, account: operator });
const asVerifier = createWalletClient({ chain: sepolia, transport, account: verifier });

const setTextCall = (name: string, key: string, value: string) =>
  encodeFunctionData({ abi: resolverAbi, functionName: "setText", args: [dnsEncode(name), key, value] });

async function confirm(label: string, hash: Hex) {
  const r = await pub.waitForTransactionReceipt({ hash });
  console.log(`${label}: ${r.status} https://sepolia.etherscan.io/tx/${hash}`);
  if (r.status !== "success") throw new Error(`${label} failed`);
  return hash;
}

async function hasTextRole(key: string, who: Hex) {
  const resource = BigInt(keccak256(toBytes(key)));
  try {
    return await pub.readContract({ address: resolver, abi: resolverAbi, functionName: "hasRoles", args: [resource, ENS_ROLES.SET_TEXT, who] });
  } catch {
    return false;
  }
}

async function grant(keys: readonly string[], who: Hex, label: string) {
  const missing: string[] = [];
  for (const k of keys) if (!(await hasTextRole(k, who))) missing.push(k);
  if (!missing.length) return console.log(`${label}: roles already granted`);
  const calls = missing.map((k) =>
    encodeFunctionData({ abi: resolverAbi, functionName: "grantSetterRoles", args: [setTextCall("", k, ""), who] }));
  return confirm(`${label} (${missing.join(", ")})`, await asOperator.writeContract({ address: resolver, abi: resolverAbi, functionName: "multicall", args: [calls] }));
}

async function main() {
  console.log("resolver", resolver, "operator", operator.address, "verifier", verifier.address);
  state.operatorRolesTx = (await grant(LISTING_KEYS, operator.address, "grant operator listing keys")) ?? state.operatorRolesTx;
  state.verifierRolesTx = (await grant(VERIFIER_KEYS, verifier.address, "grant verifier status/proof keys")) ?? state.verifierRolesTx;

  state.listings = state.listings ?? {};
  // Optional: npx tsx scripts/ens/records.ts repay.teraan.eth  (republish one listing only)
  const only = process.argv[2];
  for (const l of catalog.filter((x) => !only || x.name === only)) {
    const values: Record<(typeof LISTING_KEYS)[number], string> = {
      "agent-context": l.context,
      "agent-endpoint[x402]": l.endpoint,
      "teraan.service": l.service,
      "teraan.version": l.version,
      "teraan.method_hash": l.methodHash,
      "teraan.model": l.model,
      "teraan.price": l.price,
      "teraan.pay_to": l.payTo,
      "teraan.coverage": JSON.stringify(l.coverage),
      "teraan.eta": String(l.etaSec),
    };
    const calls = Object.entries(values).map(([k, v]) => setTextCall(l.name, k, v));
    const listingTx = await confirm(`listing ${l.name}`, await asOperator.writeContract({ address: resolver, abi: resolverAbi, functionName: "multicall", args: [calls] }));

    const status = "active";
    const proof = await asVerifier.signTypedData({
      domain: proofDomain(resolver), types: PROOF_TYPES, primaryType: "Listing",
      message: proofMessage({ ...l, status }),
    });
    const verifierTx = await confirm(`verify ${l.name}`, await asVerifier.writeContract({
      address: resolver, abi: resolverAbi, functionName: "multicall",
      args: [[setTextCall(l.name, "teraan.status", status), setTextCall(l.name, "teraan.proof", proof)]],
    }));
    state.listings[l.name] = { listingTx, verifierTx };
    writeFileSync(OUT, JSON.stringify(state, null, 2) + "\n");
  }

  if (only) return;
  // Negative test: the operator (seller side) must not be able to mark a listing as verified.
  const target = catalog[0].name;
  try {
    await pub.simulateContract({ account: operator, address: resolver, abi: resolverAbi, functionName: "setText", args: [dnsEncode(target), "teraan.status", "active"] });
    throw new Error("NEGATIVE TEST FAILED: operator was allowed to write teraan.status");
  } catch (e) {
    if (String(e).includes("NEGATIVE TEST FAILED")) throw e;
    console.log("simulation: operator write to teraan.status reverts (expected)");
  }
  // Also land the rejected attempt on-chain so reviewers can open it on Etherscan.
  const hash = await asOperator.writeContract({ address: resolver, abi: resolverAbi, functionName: "setText", args: [dnsEncode(target), "teraan.status", "active"], gas: 120_000n });
  const r = await pub.waitForTransactionReceipt({ hash });
  console.log(`negative test on-chain: ${r.status} (expected reverted) https://sepolia.etherscan.io/tx/${hash}`);
  if (r.status !== "reverted") throw new Error("operator write to teraan.status unexpectedly succeeded");
  state.negativeTestTx = hash;
  writeFileSync(OUT, JSON.stringify(state, null, 2) + "\n");
}

main().catch((e) => { console.error(e); process.exit(1); });
