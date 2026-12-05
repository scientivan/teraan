// Resolves every Teraan listing from ENSv2 Sepolia and checks the verifier proof.
// Usage: npx tsx scripts/ens/read.ts
import { readListing, readResolver } from "../../lib/ens/read";
import { need } from "../env";

const NAMES = ["stress-a", "stress-b", "exit", "lprange", "repay"].map((l) => `${l}.teraan.eth`);

async function main() {
  const verifier = need("ENS_VERIFIER_WALLET") as `0x${string}`;
  const root = await readResolver("teraan.eth");
  console.log("teraan.eth resolver", root);
  for (const name of NAMES) {
    const l = await readListing(name, verifier, root ?? undefined);
    console.log(`${name}  service=${l.service} v${l.version} model=${l.model} price=${l.price} payTo=${l.payTo} status=${l.status} proofValid=${l.proofValid} endpoint=${l.endpoint}`);
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
