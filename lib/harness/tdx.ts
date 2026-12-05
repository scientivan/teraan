// Verifies the Phala/dstack TDX quote attached to a session quote. Same logic as
// tee/phala/verify-quote.ts, trimmed to what gates settlement:
//   Intel DCAP chain (via @phala/dcap-qvl, collateral from Phala PCCS) + TCB not revoked,
//   report_data == sha256(sessionPubKey || buyerNonce) zero-padded to 64 bytes,
//   RTMR3 replays from the event log, and (if PHALA_COMPOSE_HASH is set) the attested
//   compose-hash equals that pinned value.
// Proves: a genuine TDX CVM running the pinned attestation service attested this report_data.
// Does NOT prove the harness ran in the TEE; see docs/PHALA_TEE.md.
import { createHash } from "node:crypto";
import { getCollateralAndVerify } from "@phala/dcap-qvl";
import type { TdxEvidence } from "./attest";

type Ev = { imr: number; digest: string; event: string; event_payload: string };
const sha384 = (b: Buffer) => createHash("sha384").update(b).digest();

export async function verifyTdx(tdx: TdxEvidence, expectedReportData: string): Promise<{ ok: boolean; detail: string }> {
  try {
    const v = await getCollateralAndVerify(Buffer.from(tdx.quote.replace(/^0x/, ""), "hex"));
    const td = v.report.asTd10() ?? v.report.asTd15()?.base;
    if (!td) return { ok: false, detail: "not a TDX quote" };
    if (v.status === "Revoked") return { ok: false, detail: "TCB revoked" };

    const want = Buffer.alloc(64);
    Buffer.from(expectedReportData.replace(/^0x/, ""), "hex").copy(want);
    if (!Buffer.from(td.reportData).equals(want)) return { ok: false, detail: "TDX report_data does not match session key and nonce" };

    const events = JSON.parse(tdx.eventLog) as Ev[];
    let mr = Buffer.alloc(48);
    for (const e of events.filter((x) => x.imr === 3)) mr = sha384(Buffer.concat([mr, Buffer.from(e.digest.padEnd(96, "0"), "hex")]));
    if (!mr.equals(Buffer.from(td.rtMr3))) return { ok: false, detail: "RTMR3 event log replay mismatch" };

    const composeHash = events.find((e) => e.imr === 3 && e.event === "compose-hash")?.event_payload ?? "";
    const pinned = process.env.PHALA_COMPOSE_HASH?.replace(/^0x/, "").toLowerCase();
    if (pinned && composeHash.toLowerCase() !== pinned) return { ok: false, detail: `compose-hash ${composeHash.slice(0, 12)}… is not the pinned one` };

    return { ok: true, detail: `Intel TDX quote valid (TCB ${v.status}), compose-hash ${composeHash.slice(0, 12)}…` };
  } catch (err) {
    return { ok: false, detail: `TDX quote invalid: ${(err as Error).message}` };
  }
}
