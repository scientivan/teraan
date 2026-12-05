// ENS permission test, end to end on Sepolia. Shows that the buyer agent's choice follows ENS state.
//  1. Verifier revokes stress-a (status + fresh signature). The market must refuse it and pick stress-b.
//  2. Verifier restores stress-a. The market picks stress-a again (cheapest).
//  3. Seller (operator) changes stress-a's x402 endpoint. The old proof no longer matches,
//     so the market refuses stress-a even though its status still says active.
//  4. Verifier re-signs the listing with the new endpoint. stress-a is eligible again.
//  5. Seller restores the original endpoint and the verifier re-signs it (clean state).
// Every step prints the agent's seller verdicts read live from ENS, and the tx hashes are saved
// to deployments/sepolia-ens.json under "permissionTest".
// Usage: npx tsx scripts/ens/revoke.ts
import { readFileSync, writeFileSync } from "node:fs";
import { createPublicClient, createWalletClient, encodeFunctionData, http, parseAbi, type Hex } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { sepolia } from "viem/chains";
import { PROOF_TYPES, dnsEncode, proofDomain, proofMessage, type Listing } from "../../lib/ens/listings";
import { hexKey, opt } from "../env";
import { chooseSeller, resolveMarket } from "../../lib/agent/market";
import { DEFAULT_MANDATE } from "../../lib/agent/defaults";
import { readListing } from "../../lib/ens/read";

const OUT = "deployments/sepolia-ens.json";
const state = JSON.parse(readFileSync(OUT, "utf8"));
const resolver = state.resolver as Hex;
const NAME = "stress-a.teraan.eth";

const abi = parseAbi(["function setText(bytes name, string key, string value)", "function multicall(bytes[] calls) returns (bytes[] results)"]);
const transport = http(opt("SEPOLIA_RPC_URL", "https://ethereum-sepolia-rpc.publicnode.com"));
const pub = createPublicClient({ chain: sepolia, transport });
const operator = privateKeyToAccount(hexKey("EVM_KEY"));
const verifier = privateKeyToAccount(hexKey("ENS_VERIFIER_KEY"));
const asOperator = createWalletClient({ chain: sepolia, transport, account: operator });
const asVerifier = createWalletClient({ chain: sepolia, transport, account: verifier });
const setText = (key: string, value: string) => encodeFunctionData({ abi, functionName: "setText", args: [dnsEncode(NAME), key, value] });

const log: { step: string; tx: string; chosen: string | null; stressA: string }[] = [];

async function send(who: "operator" | "verifier", calls: Hex[]) {
  const w = who === "operator" ? asOperator : asVerifier;
  const hash = await w.writeContract({ address: resolver, abi, functionName: "multicall", args: [calls] });
  const r = await pub.waitForTransactionReceipt({ hash });
  if (r.status !== "success") throw new Error(`${who} tx reverted ${hash}`);
  return hash;
}

async function sign(l: Pick<Listing, "name" | "version" | "endpoint" | "methodHash" | "model" | "price" | "payTo" | "status">) {
  return asVerifier.signTypedData({ domain: proofDomain(resolver), types: PROOF_TYPES, primaryType: "Listing", message: proofMessage(l) });
}

// Public RPCs can lag a block behind the receipt. Wait until ENS reads back what was written.
async function settle(check: (l: Awaited<ReturnType<typeof readListing>>) => boolean) {
  for (let i = 0; i < 20; i++) {
    const l = await readListing(NAME, verifier.address, resolver);
    if (check(l)) return;
    await new Promise((r) => setTimeout(r, 3000));
  }
  throw new Error("ENS read did not reflect the write after 60 s");
}

async function verdicts(step: string, tx: string) {
  const market = await resolveMarket();
  const { chosen, verdicts: v } = chooseSeller(market, "stress_test", DEFAULT_MANDATE, 0);
  const a = v.find((x) => x.name === NAME)!;
  console.log(`\n== ${step}\n   tx https://sepolia.etherscan.io/tx/${tx}`);
  for (const x of v) console.log(`   ${x.ok ? "ok " : "no "} ${x.name} ${x.priceHbar} HBAR: ${x.reason}`);
  console.log(`   agent picks ${chosen?.name ?? "nobody"}`);
  log.push({ step, tx, chosen: chosen?.name ?? null, stressA: a.reason });
}

async function main() {
  const orig = await readListing(NAME, verifier.address, resolver);
  if (orig.status !== "active" || !orig.proofValid) throw new Error(`start state not clean: ${orig.status} proofValid=${orig.proofValid}`);
  const base = { name: NAME, version: orig.version, endpoint: orig.endpoint, methodHash: orig.methodHash, model: orig.model, price: orig.price, payTo: orig.payTo };
  const altEndpoint = `${orig.endpoint}${orig.endpoint.includes("?") ? "&" : "?"}v=2`;

  // 1. Verifier revokes.
  let tx = await send("verifier", [setText("teraan.status", "revoked"), setText("teraan.proof", await sign({ ...base, status: "revoked" }))]);
  await settle((l) => l.status === "revoked");
  await verdicts("1. verifier revokes stress-a", tx);

  // 2. Verifier restores.
  tx = await send("verifier", [setText("teraan.status", "active"), setText("teraan.proof", await sign({ ...base, status: "active" }))]);
  await settle((l) => l.status === "active" && l.proofValid);
  await verdicts("2. verifier restores stress-a", tx);

  // 3. Seller changes the endpoint without a new proof.
  tx = await send("operator", [setText("agent-endpoint[x402]", altEndpoint)]);
  await settle((l) => l.endpoint === altEndpoint);
  await verdicts("3. seller changes stress-a endpoint, proof not renewed", tx);

  // 4. Verifier re-signs the new endpoint.
  tx = await send("verifier", [setText("teraan.proof", await sign({ ...base, endpoint: altEndpoint, status: "active" }))]);
  await settle((l) => l.endpoint === altEndpoint && l.proofValid);
  await verdicts("4. verifier signs the new endpoint", tx);

  // 5. Restore the original endpoint and proof.
  const t1 = await send("operator", [setText("agent-endpoint[x402]", orig.endpoint)]);
  tx = await send("verifier", [setText("teraan.proof", await sign({ ...base, status: "active" }))]);
  await settle((l) => l.endpoint === orig.endpoint && l.proofValid);
  await verdicts(`5. original endpoint restored (seller tx ${t1})`, tx);

  state.permissionTest = { ranAt: new Date().toISOString(), listing: NAME, steps: log };
  writeFileSync(OUT, JSON.stringify(state, null, 2) + "\n");
  console.log(`\nsaved ${OUT} permissionTest`);
}

main().catch((e) => { console.error(e); process.exit(1); });
