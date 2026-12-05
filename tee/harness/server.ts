// Teraan harness inside a Phala Cloud CVM (Intel TDX, dstack).
// This is the same seller gate the Next.js app runs (lib/sellers/handler.ts), plus:
//   - every key is derived inside the TEE from dstack GetKey: session keys, the key that opens
//     sealed seller methods, the signer for quotes and model receipts, and the x402 fee payer;
//   - every session quote carries a real TDX quote whose report_data binds the session key, the
//     buyer's nonce, and the signer address, and whose RTMR3 carries this compose file's hash;
//   - the x402 facilitator runs here, so only this attested code can co-sign and submit a
//     buyer's transfer, and only after the evidence checks pass.
// What stays outside: the Vercel app forwards requests and holds only ciphertext. Gemini is
// called from here over TLS with the seller's API key (an encrypted Phala env var).
// Build: node tee/harness/build.mjs (bundles this file into dist/server.cjs and writes compose)
import http from "node:http";
import fs from "node:fs";
import { hkdf } from "@noble/hashes/hkdf.js";
import { sha256 } from "@noble/hashes/sha2.js";
import { bytesToHex, hexToBytes, utf8ToBytes } from "@noble/hashes/utils.js";
import { privateKeyToAccount } from "viem/accounts";
import { useCvmAttestation, type TdxEvidence } from "../../lib/harness/attest";
import { cvmSealPublicKey } from "../../lib/harness/run";
import { purchaseHandler, sessionHandler, type HandlerResult } from "../../lib/sellers/handler";

const PORT = Number(process.env.PORT || 8080);
const SOCKETS = ["/var/run/dstack.sock", "/run/dstack.sock"];
const SOCKET = SOCKETS.find((p) => fs.existsSync(p));

function rpc<T>(path: string, payload: unknown): Promise<T> {
  const body = JSON.stringify(payload);
  return new Promise((resolve, reject) => {
    const req = http.request({ socketPath: SOCKET, path, method: "POST", headers: { Host: "localhost", "Content-Type": "application/json", "Content-Length": Buffer.byteLength(body) } }, (res) => {
      const chunks: Buffer[] = [];
      res.on("data", (c) => chunks.push(c));
      res.on("end", () => {
        const text = Buffer.concat(chunks).toString("utf8");
        if ((res.statusCode ?? 500) >= 300) return reject(new Error(`dstack ${path} ${res.statusCode} ${text.slice(0, 200)}`));
        try { resolve(JSON.parse(text) as T); } catch (e) { reject(e); }
      });
    });
    req.setTimeout(30_000, () => req.destroy(new Error("dstack timeout")));
    req.on("error", reject);
    req.end(body);
  });
}

async function seed(): Promise<Uint8Array> {
  if (SOCKET) {
    const r = await rpc<{ key: string }>("/GetKey", { path: "teraan/harness/v1", purpose: "seed" });
    return sha256(hexToBytes(r.key.replace(/^0x/, "")));
  }
  // Local development only: no TEE, no hardware evidence. The buyer's tdx_quote check fails.
  if (!process.env.DEV_SEED) throw new Error("no dstack socket and no DEV_SEED");
  console.warn("[teraan] DEV MODE: keys derived from DEV_SEED, no TDX quote");
  return sha256(utf8ToBytes(process.env.DEV_SEED));
}

async function tdxQuote(reportData: string): Promise<TdxEvidence> {
  const hex = reportData.replace(/^0x/, "").toLowerCase();
  const q = await rpc<{ quote: string; event_log: string }>("/GetQuote", { report_data: hex });
  return { kind: "dstack-tdx-quote/v1", reportData: "0x" + hex, quote: q.quote, eventLog: q.event_log, issuedAt: new Date().toISOString() };
}

async function feePayerAccount(evm: string): Promise<string | null> {
  try {
    const r = await fetch(`https://testnet.mirrornode.hedera.com/api/v1/accounts/${evm}`);
    if (!r.ok) return null;
    return ((await r.json()) as { account?: string }).account ?? null;
  } catch { return null; }
}

const state = { signer: "", feePayerEvm: "", feePayerAccount: null as string | null, composeHash: "", mode: "" };

async function boot() {
  const s = await seed();
  const derive = (label: string) => hkdf(sha256, s, undefined, utf8ToBytes(label), 32);
  process.env.MOCK_SEAL_KEY = bytesToHex(derive("teraan/cvm/root"));
  process.env.MOCK_ATTEST_ROOT_KEY = "0x" + bytesToHex(derive("teraan/cvm/signer"));
  const feeKey = "0x" + bytesToHex(derive("teraan/cvm/fee-payer"));
  process.env.FEE_PAYER_KEY = feeKey;
  process.env.X402_FACILITATOR = "local";
  // Local development only: borrow an existing funded account as fee payer.
  if (!SOCKET && process.env.DEV_FEE_PAYER_KEY && process.env.DEV_FEE_PAYER_ACCOUNT) {
    process.env.FEE_PAYER_KEY = process.env.DEV_FEE_PAYER_KEY;
  }
  state.signer = privateKeyToAccount(process.env.MOCK_ATTEST_ROOT_KEY as `0x${string}`).address;
  state.feePayerEvm = privateKeyToAccount(process.env.FEE_PAYER_KEY as `0x${string}`).address;
  state.feePayerAccount = await feePayerAccount(state.feePayerEvm);
  if (state.feePayerAccount) process.env.FEE_PAYER_ACCOUNT = state.feePayerAccount;

  if (SOCKET) {
    // Read this CVM's own compose-hash from the RTMR3 event log of a probe quote.
    const probe = await rpc<{ event_log: string }>("/GetQuote", { report_data: "00" });
    const ev = (JSON.parse(probe.event_log) as { imr: number; event: string; event_payload: string }[]).find((e) => e.imr === 3 && e.event === "compose-hash");
    state.composeHash = ev?.event_payload ?? "";
    useCvmAttestation(tdxQuote, state.composeHash);
    state.mode = "tdx";
  } else {
    // Local development only (no dstack socket): an empty TDX quote, so the harness's own gate and
    // the local facilitator can be exercised. Any buyer rejects it at the tdx_quote check.
    useCvmAttestation(async (rd) => ({ kind: "dstack-tdx-quote/v1", reportData: rd, quote: "", eventLog: "[]", issuedAt: new Date().toISOString() }), "00".repeat(32));
    state.mode = "dev";
  }
  console.log(`[teraan] signer ${state.signer} fee payer ${state.feePayerEvm} (${state.feePayerAccount ?? "not funded yet"}) compose ${state.composeHash.slice(0, 16)}`);
}

function readBody(req: http.IncomingMessage): Promise<unknown> {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks: Buffer[] = [];
    req.on("data", (c: Buffer) => { size += c.length; if (size > 512 * 1024) { req.destroy(); reject(new Error("body too large")); } else chunks.push(c); });
    req.on("end", () => { try { resolve(JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}")); } catch (e) { reject(e); } });
    req.on("error", reject);
  });
}

function send(res: http.ServerResponse, r: HandlerResult) {
  const body = JSON.stringify(r.json);
  res.writeHead(r.status, { "Content-Type": "application/json", "Cache-Control": "no-store", ...(r.headers ?? {}) });
  res.end(body);
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url ?? "/", "http://cvm");
    if (req.method === "GET" && url.pathname === "/health") return send(res, { status: 200, json: { ok: true } });
    if (req.method === "GET" && url.pathname === "/info") {
      // Re-check funding so the fee payer starts working as soon as it has HBAR.
      if (!state.feePayerAccount) {
        state.feePayerAccount = await feePayerAccount(state.feePayerEvm);
        if (state.feePayerAccount) process.env.FEE_PAYER_ACCOUNT = state.feePayerAccount;
      }
      return send(res, { status: 200, json: { ...state, sealPubKey: cvmSealPublicKey() } });
    }
    const m = url.pathname.match(/^\/sellers\/([a-z-]+)(\/session)?$/);
    if (req.method === "POST" && m) {
      const body = await readBody(req);
      if (m[2]) return send(res, await sessionHandler(m[1], body as { buyerNonce?: string }));
      const header = (req.headers["payment-signature"] as string | undefined) ?? null;
      if (header && !process.env.FEE_PAYER_ACCOUNT) return send(res, { status: 503, json: { error: "fee payer not funded yet" } });
      return send(res, await purchaseHandler(m[1], `https://cvm${url.pathname}`, header, body as Parameters<typeof purchaseHandler>[3]));
    }
    send(res, { status: 404, json: { error: "not found" } });
  } catch (e) {
    send(res, { status: 500, json: { error: String((e as Error).message ?? e).slice(0, 300) } });
  }
});

boot().then(() => server.listen(PORT, "0.0.0.0", () => console.log(`[teraan] harness on :${PORT} (${state.mode})`)))
  .catch((e) => { console.error("[teraan] boot failed", e); process.exit(1); });
