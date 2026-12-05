// Crypto primitives for the mock TEE harness. Real TEEs (e.g. Phala dstack) derive these keys
// inside the enclave from a KMS; here they are derived from MOCK_SEAL_KEY on the server.
import { x25519 } from "@noble/curves/ed25519.js";
import { gcm } from "@noble/ciphers/aes.js";
import { hkdf } from "@noble/hashes/hkdf.js";
import { sha256 } from "@noble/hashes/sha2.js";
import { bytesToHex, hexToBytes, randomBytes, utf8ToBytes } from "@noble/hashes/utils.js";

export const toHex = (b: Uint8Array) => bytesToHex(b);
export const fromHex = (h: string) => hexToBytes(h.replace(/^0x/, ""));
export const sha256Hex = (data: string | Uint8Array) =>
  "0x" + bytesToHex(sha256(typeof data === "string" ? utf8ToBytes(data) : data));

function sealSecret(): Uint8Array {
  const k = process.env.MOCK_SEAL_KEY;
  if (!k) throw new Error("Missing MOCK_SEAL_KEY");
  return fromHex(k);
}

export function deriveKey(label: string, length = 32): Uint8Array {
  return hkdf(sha256, sealSecret(), undefined, utf8ToBytes(label), length);
}

// Session keys are derived from the session ID, so any server instance can reopen a session
// without shared memory (serverless friendly).
export function sessionKeypair(sessionId: string) {
  const priv = deriveKey(`teraan/session/${sessionId}`);
  return { priv, pub: x25519.getPublicKey(priv) };
}

export function ephemeralKeypair() {
  const priv = randomBytes(32);
  return { priv, pub: x25519.getPublicKey(priv) };
}

function sharedKey(myPriv: Uint8Array, theirPub: Uint8Array, context: string) {
  const shared = x25519.getSharedSecret(myPriv, theirPub);
  return hkdf(sha256, shared, undefined, utf8ToBytes(`teraan/${context}`), 32);
}

export type Box = { nonce: string; ciphertext: string };

export function seal(key: Uint8Array, plaintext: Uint8Array): Box {
  const nonce = randomBytes(12);
  return { nonce: toHex(nonce), ciphertext: toHex(gcm(key, nonce).encrypt(plaintext)) };
}
export function open(key: Uint8Array, box: Box): Uint8Array {
  return gcm(key, fromHex(box.nonce)).decrypt(fromHex(box.ciphertext));
}

// Buyer -> harness: encrypt input to the session public key from the attestation.
export function encryptTo(theirPubHex: string, myPriv: Uint8Array, data: unknown): Box {
  return seal(sharedKey(myPriv, fromHex(theirPubHex), "box"), utf8ToBytes(JSON.stringify(data)));
}
export function decryptFrom(theirPubHex: string, myPriv: Uint8Array, box: Box): unknown {
  return JSON.parse(new TextDecoder().decode(open(sharedKey(myPriv, fromHex(theirPubHex), "box"), box)));
}
