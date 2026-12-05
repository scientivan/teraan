// The mock harness: opens the buyer's encrypted input, unseals the seller method, runs it in the
// sandbox, asks the model the seller promised for an explanation, and returns everything the
// buyer needs to check before any fee is settled.
import sealed from "./sealed.generated.json";
import { decryptFrom, deriveKey, encryptTo, open, sessionKeypair, sha256Hex, toHex, type Box } from "./crypto";
import { issueModelReceipt, issueQuote, type MockQuote, type ModelReceipt } from "./attest";
import { runInSandbox } from "./sandbox";
import { generateFromAllowed, generateWithModel } from "../llm/gemini";
import { parseModels } from "../llm/models";

type SealedEntry = { methodHash: string; nonce: string; ciphertext: string };
const SEALED = sealed as Record<string, SealedEntry>;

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
}): Promise<{ output: HarnessOutput; plain: { result: unknown; explanation: string } }> {
  const entry = SEALED[params.listing];
  if (!entry) throw new Error(`unknown listing ${params.listing}`);
  const { priv } = sessionKeypair(params.sessionId);

  const input = decryptFrom(params.buyerPubKey, priv, params.encryptedInput);
  const source = new TextDecoder().decode(open(deriveKey(`teraan/method/${params.listing}`), entry));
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
