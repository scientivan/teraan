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
  selfCheck?: boolean; // the harness checking its own output before settling (the buyer re-checks)
}): Promise<{ ok: boolean; checks: Check[] }> {
  const qSigner = await quoteSigner(e.quote).catch(() => "0x");
  const rSigner = await receiptSigner(e.receipt).catch(() => "0x");
  // CVM mode: the signing key lives inside the TEE and is bound in report_data, so the expected
  // signer is the one the TDX quote attests (checked by tdx_quote below), not the mock root.
  const cvm = !!e.quote.signer;
  const expectedSigner = (cvm ? e.quote.signer! : MOCK_ATTEST_ROOT).toLowerCase();
  const pinned = process.env.PHALA_COMPOSE_HASH ? "0x" + process.env.PHALA_COMPOSE_HASH.replace(/^0x/, "").toLowerCase() : null;
  const measurementOk = cvm ? (e.selfCheck || (!!pinned && e.quote.measurement.toLowerCase() === pinned)) : e.quote.measurement === HARNESS_MEASUREMENT;
  const checks: Check[] = [
    { id: "quote_signature", ok: qSigner.toLowerCase() === expectedSigner, detail: cvm ? `signed by ${qSigner}, a key derived inside the CVM` : `signed by ${qSigner} (mock root ${MOCK_ATTEST_ROOT})` },
    { id: "measurement", ok: measurementOk, detail: cvm ? `CVM compose-hash ${e.quote.measurement.slice(0, 18)}…` : `harness ${e.quote.measurement.slice(0, 18)}…` },
    { id: "report_data", ok: e.quote.buyerNonce === e.buyerNonce && e.quote.reportData === reportDataFor(e.quote.sessionPubKey, e.buyerNonce, e.quote.signer), detail: cvm ? "session key and signer key bound to buyer nonce" : "session key bound to buyer nonce" },
    { id: "method_hash", ok: e.executedMethodHash === e.ens.methodHash, detail: `ran ${e.executedMethodHash.slice(0, 18)}…, ENS ${e.ens.methodHash.slice(0, 18)}…` },
    { id: "model_receipt_signature", ok: rSigner.toLowerCase() === expectedSigner, detail: `signed by ${rSigner}` },
    { id: "model_version", ok: parseModels(e.ens.model).includes(e.receipt.modelVersion), detail: `answered by ${e.receipt.modelVersion}, ENS allows ${parseModels(e.ens.model).join(" or ")}` },
    { id: "ens_status", ok: e.ens.status === "active", detail: `ENS status ${e.ens.status}` },
    { id: "ens_proof", ok: e.ens.proofValid, detail: e.ens.proofValid ? "verifier signature matches records" : "verifier signature missing or stale" },
  ];
  // Only when a hardware quote is attached (TEE_MODE=phala). A failed or forged quote blocks settlement.
  // When this side runs with TEE_MODE=phala, a missing quote is a failure too, so a seller cannot
  // silently downgrade to the software-only mock.
  // Inside the CVM the harness skips verifying its own TDX quote; the buyer always verifies it.
  if (e.selfCheck && cvm) { /* own quote, checked by the buyer */ }
  else if (e.quote.tdx) checks.push({ id: "tdx_quote", ...(await verifyTdx(e.quote.tdx, e.quote.reportData)) });
  else if (cvm || process.env.TEE_MODE === "phala" || process.env.TEE_MODE === "cvm") checks.push({ id: "tdx_quote", ok: false, detail: "no Intel TDX quote attached (downgrade to mock refused)" });
  return { ok: checks.every((c) => c.ok), checks };
}
