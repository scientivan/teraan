// Seals seller methods. Plaintext lives in sellers/*.js (never committed). Output:
// lib/harness/sealed.generated.json with AES-GCM ciphertext per method and the sha256 of the
// exact plaintext the sandbox will run. That hash is what sellers publish on ENS as teraan.method_hash.
import { readFileSync, writeFileSync } from "node:fs";
import "./env";
import { deriveKey, seal, sha256Hex } from "../lib/harness/crypto";

const NAMES = ["stress-a", "stress-b", "exit", "lprange", "repay"];
const helper = readFileSync("sellers/_lp.js", "utf8");
const out: Record<string, { methodHash: string; nonce: string; ciphertext: string }> = {};
for (const name of NAMES) {
  const source = `${helper}\n${readFileSync(`sellers/${name}.js`, "utf8")}`;
  const box = seal(deriveKey(`teraan/method/${name}`), new TextEncoder().encode(source));
  out[name] = { methodHash: sha256Hex(source), ...box };
  console.log(name, out[name].methodHash);
}
writeFileSync("lib/harness/sealed.generated.json", JSON.stringify(out, null, 2) + "\n");
