// The mock harness: opens the buyer's encrypted input, unseals the seller method, runs it in the
// sandbox, asks the model the seller promised for an explanation, and returns everything the
// buyer needs to check before any fee is settled.
import sealed from "./sealed.generated.json";
import { x25519 } from "@noble/curves/ed25519.js";
import { decryptFrom, deriveKey, encryptTo, open, sessionKeypair, sha256Hex, toHex, type Box } from "./crypto";
import { issueModelReceipt, issueQuote, type MockQuote, type ModelReceipt } from "./attest";
import { runInSandbox } from "./sandbox";
import { generateFromAllowed, generateWithModel } from "../llm/gemini";
import { parseModels } from "../llm/models";

type SealedEntry = { methodHash: string; nonce: string; ciphertext: string };
const SEALED = sealed as Record<string, SealedEntry>;

// A method sealed by its seller to the CVM's public key (tee/harness/sealed.cvm.json). Only the
// harness that holds the CVM-derived private key can open it; the forwarding server cannot.
export type SealedForCvm = { ephPub: string; box: Box };
const cvmSealKeypair = () => { const priv = deriveKey("teraan/cvm-seal/x25519"); return { priv, pub: x25519.getPublicKey(priv) }; };
export const cvmSealPublicKey = () => toHex(cvmSealKeypair().pub);

export function sealedNames() {
  return Object.keys(SEALED);
}

export async function openSession(sessionId: string, buyerNonce: string): Promise<MockQuote> {
  const { pub } = sessionKeypair(sessionId);
  return issueQuote(sessionId, toHex(pub), buyerNonce);
}

export type HarnessOutput = {
  executedMethodHash: string;
  receipt: ModelReceipt;
  sealedOutput: Box; // encrypted to the buyer's ephemeral key
  outputSha256: string;
};

export async function runSealed(params: {
  listing: string; // e.g. "stress-a"
  promisedModel: string; // models published on ENS, ordered and comma separated
  sessionId: string;
  buyerPubKey: string;
  encryptedInput: Box;
  modelOverride?: string; // set only to stage a dishonest seller
  sealedMethod?: SealedForCvm; // CVM mode: the method arrives sealed to the CVM key
}): Promise<{ output: HarnessOutput; plain: { result: unknown; explanation: string } }> {
  const { priv } = sessionKeypair(params.sessionId);
  const input = decryptFrom(params.buyerPubKey, priv, params.encryptedInput);
  let source: string;
  if (params.sealedMethod) {
    source = decryptFrom(params.sealedMethod.ephPub, cvmSealKeypair().priv, params.sealedMethod.box) as string;
  } else {
    const entry = SEALED[params.listing];
    if (!entry) throw new Error(`unknown listing ${params.listing}`);
    source = new TextDecoder().decode(open(deriveKey(`teraan/method/${params.listing}`), entry));
  }
  const executedMethodHash = sha256Hex(source);

  const method = await runInSandbox(source, input);
  // The seller may fall back between the models it promised. A staged dishonest seller uses one it did not.
  const llm = params.modelOverride
    ? await generateWithModel(params.modelOverride, method.explainPrompt)
    : await generateFromAllowed(parseModels(params.promisedModel), method.explainPrompt);
  const receipt = await issueModelReceipt(llm.requestedModel, llm.modelVersion, method.explainPrompt, llm.text);

  const plain = { result: method.result, explanation: llm.text.trim() };
  const sealedOutput = encryptTo(params.buyerPubKey, priv, plain);
  return { output: { executedMethodHash, receipt, sealedOutput, outputSha256: sha256Hex(JSON.stringify(plain)) }, plain };
}

// Plaintext of a sealed method, for the offline eval replay only (needs MOCK_SEAL_KEY).
export function methodSource(listing: string): string {
  const entry = SEALED[listing];
  if (!entry) throw new Error(`unknown listing ${listing}`);
  return new TextDecoder().decode(open(deriveKey(`teraan/method/${listing}`), entry));
}
