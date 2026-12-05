// Seals every seller method to the public key of the harness running in the Phala CVM.
// Runs on the seller's machine: plaintext (sellers/*.js) never leaves it. The output file holds
// only ciphertext and is safe to commit and to forward through Vercel.
// Usage: npx tsx scripts/seal-cvm.ts https://<cvm-endpoint>
import { readFileSync, writeFileSync } from "node:fs";
import { encryptTo, ephemeralKeypair, sha256Hex, toHex } from "../lib/harness/crypto";

const NAMES = ["stress-a", "stress-b", "exit", "lprange", "repay"];
async function main() {
  const base = process.argv[2];
  if (!base) throw new Error("usage: seal-cvm.ts <cvm url>");
  const info = (await (await fetch(new URL("/info", base))).json()) as { sealPubKey: string; composeHash: string; signer: string };
  const helper = readFileSync("sellers/_lp.js", "utf8");
  const methods: Record<string, { ephPub: string; box: unknown; methodHash: string }> = {};
  for (const name of NAMES) {
    const source = `${helper}\n${readFileSync(`sellers/${name}.js`, "utf8")}`;
    const eph = ephemeralKeypair();
    methods[name] = { ephPub: toHex(eph.pub), box: encryptTo(info.sealPubKey, eph.priv, source), methodHash: sha256Hex(source) };
    console.log(name, methods[name].methodHash);
  }
  writeFileSync("tee/harness/sealed.cvm.json", JSON.stringify({ sealPubKey: info.sealPubKey, composeHash: info.composeHash, signer: info.signer, methods }, null, 2) + "\n");
  console.log("wrote tee/harness/sealed.cvm.json for", base);
}
main().catch((e) => { console.error(e); process.exit(1); });
