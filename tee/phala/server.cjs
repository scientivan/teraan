// Teraan attestation service for a Phala Cloud CVM (Intel TDX, dstack).
//
// WHAT THIS IS: a tiny HTTP service that asks the dstack guest agent for a TDX quote whose
// 64-byte report_data carries a value the caller chooses. It has zero npm dependencies so it can
// run on a public, digest-pinned node image with this source inlined in docker-compose.yml.
// That matters: the compose file (and therefore this code) is hashed into the compose-hash,
// which dstack extends into RTMR3 at boot. A verifier can recompute it from docker-compose.yml.
//
// It speaks the same RPC the official @phala/dstack-sdk uses (DstackClient.getQuote ->
// POST /GetQuote {"report_data": hex} on /var/run/dstack.sock). We call it directly to avoid a
// build step and an image push.
//
// WHAT THIS DOES NOT PROVE (read before quoting it in a pitch):
// - This service quotes ANY report_data it is given. A quote from it proves "a genuine TDX CVM
//   running exactly this compose file was asked to attest value R". It does NOT prove that the
//   key behind R lives inside the TEE, and it does NOT prove the Teraan harness (decryption,
//   sealed seller methods, QuickJS sandbox) ran inside a TEE. If the harness still runs on
//   Vercel, the Vercel operator can still read seller methods and buyer inputs.
// - Full protection needs the harness itself in this CVM: session keys derived inside the CVM
//   (dstack getKey), seller methods unsealed with a CVM-derived key, and the buyer encrypting to
//   a key that only the CVM holds. See docs/PHALA_TEE.md.
"use strict";
const http = require("node:http");
const fs = require("node:fs");

const PORT = Number(process.env.PORT || 8080);
const SOCKETS = ["/var/run/dstack.sock", "/run/dstack.sock", "/var/run/dstack/dstack.sock", "/run/dstack/dstack.sock"];
// DSTACK_SIMULATOR_ENDPOINT lets the same file run against `phala simulator start` locally.
const SIM = process.env.DSTACK_SIMULATOR_ENDPOINT || "";
const SOCKET = SIM.startsWith("/") ? SIM : SOCKETS.find((p) => fs.existsSync(p)) || SOCKETS[0];

function rpc(path, payload) {
  const body = JSON.stringify(payload);
  const opts = { path, method: "POST", agent: false, headers: { "Content-Type": "application/json", "Content-Length": Buffer.byteLength(body) } };
  if (SIM && !SIM.startsWith("/")) {
    const u = new URL(path, SIM);
    Object.assign(opts, { hostname: u.hostname, port: u.port, path: u.pathname });
  } else {
    Object.assign(opts, { socketPath: SOCKET, headers: { ...opts.headers, Host: "localhost" } });
  }
  return new Promise((resolve, reject) => {
    const req = http.request(opts, (res) => {
      const chunks = [];
      res.on("data", (c) => chunks.push(c));
      res.on("end", () => {
        const text = Buffer.concat(chunks).toString("utf8");
        if (res.statusCode < 200 || res.statusCode >= 300) return reject(new Error("dstack " + path + " " + res.statusCode + " " + text.slice(0, 200)));
        try { resolve(JSON.parse(text)); } catch (e) { reject(e); }
      });
    });
    req.setTimeout(30000, () => req.destroy(new Error("dstack timeout")));
    req.on("error", reject);
    req.end(body);
  });
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on("data", (c) => {
      size += c.length;
      if (size > 4096) { req.destroy(); reject(new Error("body too large")); }
      else chunks.push(c);
    });
    req.on("end", () => { try { resolve(JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}")); } catch (e) { reject(e); } });
    req.on("error", reject);
  });
}

function send(res, status, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(status, { "Content-Type": "application/json", "Content-Length": Buffer.byteLength(body), "Cache-Control": "no-store" });
  res.end(body);
}

const server = http.createServer(async (req, res) => {
  try {
    if (req.method === "GET" && req.url === "/health") return send(res, 200, { ok: true });
    // /info returns tcb_info.app_compose so a verifier can recompute the compose-hash.
    if (req.method === "GET" && req.url === "/info") {
      const info = await rpc("/Info", {});
      return send(res, 200, info);
    }
    if (req.method === "POST" && req.url === "/quote") {
      const { reportData } = await readJson(req);
      const hex = String(reportData || "").replace(/^0x/i, "").toLowerCase();
      // Up to 64 bytes. dstack zero-pads shorter values on the right.
      if (!/^[0-9a-f]*$/.test(hex) || hex.length === 0 || hex.length > 128 || hex.length % 2) {
        return send(res, 400, { error: "reportData must be 1..64 bytes of hex" });
      }
      const q = await rpc("/GetQuote", { report_data: hex });
      if (q && q.error) return send(res, 502, { error: String(q.error) });
      return send(res, 200, {
        kind: "dstack-tdx-quote/v1",
        reportData: "0x" + hex,
        quote: q.quote,          // hex-encoded TDX quote v4 (header, TD report incl. MRTD/RTMR0-3/report_data, Intel-signed cert chain)
        eventLog: q.event_log,   // JSON string; RTMR3 events include compose-hash, instance-id, key-provider
        vmConfig: q.vm_config,   // needed by dstack-verifier for full OS measurement checks
        issuedAt: new Date().toISOString(),
      });
    }
    send(res, 404, { error: "not found" });
  } catch (e) {
    send(res, 500, { error: String((e && e.message) || e) });
  }
});

server.listen(PORT, "0.0.0.0", () => console.log("teraan attestation service on :" + PORT + (SIM ? " (simulator " + SIM + ")" : " (socket " + SOCKET + ")")));
