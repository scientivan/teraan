import { parseModels } from "../llm/models";
// Checks that gate settlement. The harness runs them before calling /settle, and the buyer runs
// them again on what it receives. Any failure means: do not use the result, do not pay.
import { verifyTdx } from "./tdx";
import { HARNESS_MEASUREMENT, MOCK_ATTEST_ROOT, quoteSigner, receiptSigner, reportDataFor, type MockQuote, type ModelReceipt } from "./attest";

export type CheckId = "quote_signature" | "measurement" | "report_data" | "method_hash" | "model_receipt_signature" | "model_version" | "ens_status" | "ens_proof" | "tdx_quote";
export type Check = { id: CheckId; ok: boolean; detail: string };

export async function verifyEvidence(e: {
  quote: MockQuote; buyerNonce: string; executedMethodHash: string; receipt: ModelReceipt;
  ens: { methodHash: string; model: string; status: string; proofValid: boolean };
}): Promise<{ ok: boolean; checks: Check[] }> {
  const qSigner = await quoteSigner(e.quote).catch(() => "0x");
  const rSigner = await receiptSigner(e.receipt).catch(() => "0x");
  const checks: Check[] = [
    { id: "quote_signature", ok: qSigner.toLowerCase() === MOCK_ATTEST_ROOT.toLowerCase(), detail: `signed by ${qSigner} (mock root ${MOCK_ATTEST_ROOT})` },
    { id: "measurement", ok: e.quote.measurement === HARNESS_MEASUREMENT, detail: `harness ${e.quote.measurement.slice(0, 18)}…` },
    { id: "report_data", ok: e.quote.buyerNonce === e.buyerNonce && e.quote.reportData === reportDataFor(e.quote.sessionPubKey, e.buyerNonce), detail: "session key bound to buyer nonce" },
    { id: "method_hash", ok: e.executedMethodHash === e.ens.methodHash, detail: `ran ${e.executedMethodHash.slice(0, 18)}…, ENS ${e.ens.methodHash.slice(0, 18)}…` },
    { id: "model_receipt_signature", ok: rSigner.toLowerCase() === MOCK_ATTEST_ROOT.toLowerCase(), detail: `signed by ${rSigner}` },
    { id: "model_version", ok: parseModels(e.ens.model).includes(e.receipt.modelVersion), detail: `answered by ${e.receipt.modelVersion}, ENS allows ${parseModels(e.ens.model).join(" or ")}` },
    { id: "ens_status", ok: e.ens.status === "active", detail: `ENS status ${e.ens.status}` },
    { id: "ens_proof", ok: e.ens.proofValid, detail: e.ens.proofValid ? "verifier signature matches records" : "verifier signature missing or stale" },
  ];
  // Only when a hardware quote is attached (TEE_MODE=phala). A failed or forged quote blocks settlement.
  // When this side runs with TEE_MODE=phala, a missing quote is a failure too, so a seller cannot
  // silently downgrade to the software-only mock.
  if (e.quote.tdx) checks.push({ id: "tdx_quote", ...(await verifyTdx(e.quote.tdx, e.quote.reportData)) });
  else if (process.env.TEE_MODE === "phala") checks.push({ id: "tdx_quote", ok: false, detail: "no Intel TDX quote attached (downgrade to mock refused)" });
  return { ok: checks.every((c) => c.ok), checks };
}
