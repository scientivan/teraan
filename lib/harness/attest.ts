// MOCK TEE ATTESTATION. This module stands in for a hardware quote (Intel TDX via Phala dstack)
// and for a confidential-AI model receipt (Phala Private AI). The shapes mirror the real ones:
//   quote   = sign(measurement, reportData = sha256(sessionPubKey || buyerNonce), sessionPubKey)
//   receipt = sign(modelVersion, sha256(request), sha256(response))
// The signer is a software key (MOCK_ATTEST_ROOT_KEY), NOT a hardware root of trust.
// Swapping in a real TEE means replacing this file; the checks in verify.ts stay the same.
import { privateKeyToAccount } from "viem/accounts";
import { recoverMessageAddress, type Hex } from "viem";
import measurement from "./measurement.json";
import { sha256Hex } from "./crypto";

// Public address of the mock attestation root. Published in the README and shown in the UI.
export const MOCK_ATTEST_ROOT = "0x267CDC21bEBB12C9151521f376d88B371e6E0B44" as const;
export const HARNESS_MEASUREMENT: string = measurement.measurement;

// Hardware evidence from the Phala CVM attestation service (tee/phala/server.cjs). Present only
// when TEE_MODE=phala and the service answered. It is NOT covered by the mock signature; it is
// checked on its own (Intel DCAP chain + report_data + RTMR3) in tdx.ts.
export type TdxEvidence = { kind: "dstack-tdx-quote/v1"; reportData: string; quote: string; eventLog: string; issuedAt: string };

export type MockQuote = {
  kind: "teraan-mock-tee-quote/v1";
  measurement: string;
  sessionId: string;
  sessionPubKey: string;
  buyerNonce: string;
  reportData: string;
  issuedAt: string;
  signature: Hex;
  tdx?: TdxEvidence;
  // CVM mode: address of the signing key derived inside the CVM. It is part of report_data, so
  // the TDX quote binds this key to the attested code. Absent for the software mock.
  signer?: string;
};

export type ModelReceipt = {
  kind: "teraan-mock-model-receipt/v1";
  requestedModel: string;
  modelVersion: string;
  requestSha256: string;
  responseSha256: string;
  signature: Hex;
};

// Inside the CVM, tee/harness/server.ts registers a function that asks the local dstack socket
// for a TDX quote, and sets MOCK_ATTEST_ROOT_KEY to a key derived inside the TEE.
type LocalQuoter = (reportData: string) => Promise<TdxEvidence>;
let localQuoter: LocalQuoter | null = null;
let localMeasurement: string | null = null;
export function useCvmAttestation(q: LocalQuoter, composeHash: string) { localQuoter = q; localMeasurement = "0x" + composeHash.replace(/^0x/, ""); }
export const inCvm = () => localQuoter !== null;

function root() {
  const key = process.env.MOCK_ATTEST_ROOT_KEY;
  if (!key) throw new Error("Missing MOCK_ATTEST_ROOT_KEY");
  return privateKeyToAccount(key as Hex);
}

const quoteBody = (q: Omit<MockQuote, "signature" | "tdx">) =>
  JSON.stringify([q.kind, q.measurement, q.sessionId, q.sessionPubKey, q.buyerNonce, q.reportData, q.issuedAt]);
const receiptBody = (r: Omit<ModelReceipt, "signature">) =>
  JSON.stringify([r.kind, r.requestedModel, r.modelVersion, r.requestSha256, r.responseSha256]);

export const reportDataFor = (sessionPubKey: string, buyerNonce: string, signer?: string) =>
  sha256Hex(sessionPubKey + buyerNonce + (signer ? signer.toLowerCase() : ""));

// TEE_MODE=phala: also ask the Phala CVM for a real TDX quote over the same report_data.
// Falls back to mock-only if the service is down, so the demo keeps working (the buyer then
// sees no tdx_quote check). The harness itself still runs here, not in the CVM.
async function phalaQuote(reportData: string): Promise<TdxEvidence | undefined> {
  if (process.env.TEE_MODE !== "phala") return undefined;
  const url = process.env.PHALA_ATTEST_URL;
  if (!url) throw new Error("TEE_MODE=phala needs PHALA_ATTEST_URL");
  try {
    const r = await fetch(new URL("/quote", url), {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ reportData }), signal: AbortSignal.timeout(10_000),
    });
    if (!r.ok) throw new Error(`attestation service ${r.status}`);
    return (await r.json()) as TdxEvidence;
  } catch (e) {
    console.warn("[attest] Phala quote unavailable, mock quote only:", (e as Error).message);
    return undefined;
  }
}

export async function issueQuote(sessionId: string, sessionPubKey: string, buyerNonce: string): Promise<MockQuote> {
  if (localQuoter) {
    // CVM mode: measurement is the attested compose-hash, and the signer key is bound in report_data.
    const signer = root().address;
    const body: Omit<MockQuote, "signature" | "tdx"> = {
      kind: "teraan-mock-tee-quote/v1", measurement: localMeasurement!, sessionId, sessionPubKey, buyerNonce,
      reportData: reportDataFor(sessionPubKey, buyerNonce, signer), issuedAt: new Date().toISOString(),
    };
    const tdx = await localQuoter(body.reportData);
    return { ...body, signature: await root().signMessage({ message: quoteBody(body) }), tdx, signer };
  }
  const body: Omit<MockQuote, "signature" | "tdx"> = {
    kind: "teraan-mock-tee-quote/v1", measurement: HARNESS_MEASUREMENT, sessionId, sessionPubKey, buyerNonce,
    reportData: reportDataFor(sessionPubKey, buyerNonce), issuedAt: new Date().toISOString(),
  };
  const tdx = await phalaQuote(body.reportData);
  return { ...body, signature: await root().signMessage({ message: quoteBody(body) }), ...(tdx ? { tdx } : {}) };
}

export async function issueModelReceipt(requestedModel: string, modelVersion: string, request: string, response: string): Promise<ModelReceipt> {
  const body: Omit<ModelReceipt, "signature"> = {
    kind: "teraan-mock-model-receipt/v1", requestedModel, modelVersion,
    requestSha256: sha256Hex(request), responseSha256: sha256Hex(response),
  };
  return { ...body, signature: await root().signMessage({ message: receiptBody(body) }) };
}

export async function quoteSigner(q: MockQuote) {
  const { signature, tdx: _tdx, signer: _signer, ...body } = q;
  return recoverMessageAddress({ message: quoteBody(body), signature });
}
export async function receiptSigner(r: ModelReceipt) {
  const { signature, ...body } = r;
  return recoverMessageAddress({ message: receiptBody(body), signature });
}
