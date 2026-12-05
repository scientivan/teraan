// Offline verifier for a Teraan Phala/dstack TDX quote. Runs OUTSIDE the CVM (that is the point).
//
// Usage (from tee/phala/, after `npm i`):
//   npx tsx verify-quote.ts --url https://<app-id>-8080.<gateway>.phala.network      # live: fresh nonce
//   npx tsx verify-quote.ts --file quote.json --report-data 0x<32B> [--info info.json] [--compose docker-compose.yml]
//   add --phala-api to also cross-check with Phala's public verify endpoint (sends only the quote)
//   add --strict to require TCB status UpToDate
//
// Checks, in order:
//   1. dcap      Intel DCAP chain: quote signature -> QE report -> PCK cert -> Intel SGX root CA,
//                plus TCB status, using @phala/dcap-qvl with collateral from Phala's PCCS.
//   2. report_data   the 64-byte report_data in the signed TD report equals the expected value
//                (Teraan: sha256(sessionPubKey || buyerNonce), right-padded with zeros).
//   3. rtmr3     replaying the RTMR3 events of the event log reproduces RTMR3 in the signed report.
//   4. compose_hash  the compose-hash event digest is well formed, and (with --info) its payload
//                equals sha256(app_compose); (with --compose) app_compose embeds this repo's
//                docker-compose.yml byte for byte.
//
// What a pass proves: genuine Intel TDX hardware (as of Intel's current TCB data) signed a report
// for a VM whose RTMR3 commits to that compose-hash, and the report carries the expected
// report_data. What it does NOT prove: that the code calling /quote keeps the session key inside
// the TEE. The attestation service quotes whatever it is asked to. See docs/PHALA_TEE.md.
// Also not checked here: MRTD/RTMR0-2 against a known dstack OS image (use dstack-verifier or
// Phala trust-center for that) and KMS/on-chain governance.
import { createHash, randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { getCollateralAndVerify, Quote } from "@phala/dcap-qvl";

type Ev = { imr: number; event_type: number; digest: string; event: string; event_payload: string };
type Check = { id: string; ok: boolean; detail: string };

const args = process.argv.slice(2);
const flag = (n: string) => args.includes(`--${n}`);
const opt = (n: string) => {
  const i = args.indexOf(`--${n}`);
  return i >= 0 ? args[i + 1] : undefined;
};
const strip = (h: string) => h.replace(/^0x/i, "").toLowerCase();
const sha256 = (b: Buffer | string) => createHash("sha256").update(b).digest();
const sha384 = (b: Buffer) => createHash("sha384").update(b).digest();
const hex = (b: Uint8Array) => Buffer.from(b).toString("hex");

// dstack runtime event digest: sha384(u32le(event_type) || ":" || event || ":" || payload).
// Source: Dstack-TEE/dstack cc-eventlog (runtime events, event_type 0x08000001). Verified here
// against the simulator's event log; if a future event-log version changes the formula this
// check reports it rather than silently passing.
function runtimeDigest(e: Ev) {
  const t = Buffer.alloc(4);
  t.writeUInt32LE(e.event_type >>> 0);
  return sha384(Buffer.concat([t, Buffer.from(":"), Buffer.from(e.event, "utf8"), Buffer.from(":"), Buffer.from(e.event_payload, "hex")]));
}

function replayRtmr(events: Ev[], imr: number) {
  let mr: Buffer = Buffer.alloc(48);
  for (const e of events.filter((x) => x.imr === imr)) {
    let d = Buffer.from(e.digest, "hex");
    if (d.length < 48) d = Buffer.concat([d, Buffer.alloc(48 - d.length)]);
    mr = sha384(Buffer.concat([mr, d]));
  }
  return mr;
}

async function main() {
  let quoteHex: string;
  let eventLog: string;
  let expected = opt("report-data");
  let appCompose: string | undefined;

  const url = opt("url");
  if (url) {
    expected = expected ?? "0x" + hex(randomBytes(32)); // fresh challenge so the quote cannot be a replay
    const r = await fetch(new URL("/quote", url), { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ reportData: expected }) });
    const j = (await r.json()) as { quote: string; eventLog: string; error?: string };
    if (!r.ok) throw new Error(`/quote ${r.status} ${j.error}`);
    quoteHex = j.quote;
    eventLog = j.eventLog;
    const info = (await (await fetch(new URL("/info", url))).json()) as { tcb_info?: string | { app_compose?: string } };
    const tcb = typeof info.tcb_info === "string" ? JSON.parse(info.tcb_info) : info.tcb_info;
    appCompose = tcb?.app_compose;
  } else {
    const file = opt("file");
    if (!file || !expected) throw new Error("need --url, or --file and --report-data");
    const j = JSON.parse(readFileSync(file, "utf8"));
    quoteHex = j.quote;
    eventLog = j.eventLog ?? j.event_log;
    const infoFile = opt("info");
    if (infoFile) {
      const info = JSON.parse(readFileSync(infoFile, "utf8"));
      const tcb = typeof info.tcb_info === "string" ? JSON.parse(info.tcb_info) : info.tcb_info;
      appCompose = tcb?.app_compose;
    }
  }

  const raw = Buffer.from(strip(quoteHex), "hex");
  const events = JSON.parse(eventLog) as Ev[];
  const checks: Check[] = [];

  // 1. DCAP signature chain + TCB status
  let td: { reportData: Uint8Array; rtMr3: Uint8Array; mrTd: Uint8Array } | null = null;
  try {
    const v = await getCollateralAndVerify(raw);
    td = v.report.asTd10() ?? v.report.asTd15()?.base ?? null;
    const okStatus = flag("strict") ? v.status === "UpToDate" : v.status !== "Revoked";
    checks.push({ id: "dcap", ok: okStatus && !!td, detail: `Intel DCAP chain valid, TCB status ${v.status}${v.advisory_ids.length ? `, advisories ${v.advisory_ids.join(",")}` : ""}` });
  } catch (e) {
    checks.push({ id: "dcap", ok: false, detail: `DCAP verification failed: ${(e as Error).message}` });
    // Still parse (unverified) so the remaining checks can explain what the quote claims.
    const q = Quote.parse(raw);
    td = q.report.asTd10() ?? q.report.asTd15()?.base ?? null;
  }
  if (!td) throw new Error("not a TDX quote");

  // 2. report_data binding
  const want = Buffer.alloc(64);
  Buffer.from(strip(expected!), "hex").copy(want);
  const got = Buffer.from(td.reportData);
  checks.push({ id: "report_data", ok: got.equals(want), detail: `quote ${hex(got).slice(0, 64)}…, expected ${hex(want).slice(0, 64)}…` });

  // 3. RTMR3 replay
  const replayed = replayRtmr(events, 3);
  checks.push({ id: "rtmr3", ok: replayed.equals(Buffer.from(td.rtMr3)), detail: `replayed ${hex(replayed).slice(0, 24)}…, quote ${hex(td.rtMr3).slice(0, 24)}…` });

  // 4. compose-hash
  const ev = events.find((e) => e.imr === 3 && e.event === "compose-hash");
  if (!ev) {
    checks.push({ id: "compose_hash", ok: false, detail: "no compose-hash event in RTMR3" });
  } else {
    const digestOk = runtimeDigest(ev).toString("hex") === ev.digest.toLowerCase();
    let detail = `attested compose-hash ${ev.event_payload}`;
    let ok = digestOk;
    if (!digestOk) detail += " (event digest does not match its payload)";
    if (appCompose) {
      const calc = sha256(appCompose).toString("hex");
      ok = ok && calc === ev.event_payload.toLowerCase();
      detail += calc === ev.event_payload.toLowerCase() ? ", equals sha256(app_compose)" : `, but sha256(app_compose) is ${calc}`;
      const composeFile = opt("compose");
      if (composeFile) {
        const embedded = (JSON.parse(appCompose) as { docker_compose_file?: string }).docker_compose_file;
        const same = embedded === readFileSync(composeFile, "utf8");
        ok = ok && same;
        detail += same ? `, app_compose embeds ${composeFile} byte for byte` : `, app_compose does NOT embed ${composeFile}`;
      }
    } else {
      detail += " (no app_compose given, so not linked to source)";
    }
    checks.push({ id: "compose_hash", ok, detail });
  }

  const out: Record<string, unknown> = { reportData: expected, mrTd: hex(td.mrTd), rtmr3: hex(td.rtMr3), checks, ok: checks.every((c) => c.ok) };

  if (flag("phala-api")) {
    const r = await fetch("https://cloud-api.phala.com/api/v1/attestations/verify", {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ hex: strip(quoteHex) }),
    });
    const j = (await r.json().catch(() => ({}))) as { quote?: { verified?: boolean } };
    out.phalaApi = { http: r.status, verified: j.quote?.verified ?? null };
  }

  console.log(JSON.stringify(out, null, 2));
  process.exit(out.ok ? 0 : 1);
}

main().catch((e) => {
  console.error(e);
  process.exit(2);
});
