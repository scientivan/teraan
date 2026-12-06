# Phala Cloud TEE: Real TDX Quotes for the Teraan Session

This replaces the software-signed session quote of `docs/MOCK_TEE.md` with a hardware quote from an Intel TDX confidential VM (CVM) on Phala Cloud, while keeping the mock as a fallback. Status on 2026-12-06 07:00 WIB: **the live app runs in full CVM mode** (`TEE_MODE=cvm`). The seller gate, the sealed methods, the Gemini call and the x402 facilitator run inside the CVM `teraan-harness`. See "Full Harness in the CVM (live)". The sections below it record how the project got there.

## What Was Built

| File | Purpose |
|---|---|
| `tee/phala/server.cjs` | Attestation service. `POST /quote {reportData}` returns the raw TDX quote and event log from the dstack guest agent; `GET /info` returns `tcb_info.app_compose`; `GET /health`. Zero npm dependencies. |
| `tee/phala/make-compose.mjs` | Writes `docker-compose.yml` with `server.cjs` inlined into a public `node:22-alpine` image pinned by digest. No image build or registry push needed, and the service code is covered by the compose-hash. |
| `tee/phala/docker-compose.yml` | Generated. Mounts `/var/run/dstack.sock`, exposes port 8080. |
| `tee/phala/verify-quote.ts` | Offline verifier: Intel DCAP chain and TCB status (`@phala/dcap-qvl`), report_data match, RTMR3 event-log replay, compose-hash link to `app_compose` and to the local compose file. Optional cross-check with Phala's public verify API. |
| `tee/phala/harness.diff` | Proposed, **not applied**, change to `lib/harness` (shown below). |
| `tee/phala/package.json` | Local deps: `@phala/dcap-qvl@0.7.3`, `phala@1.2.9` CLI with a dependency fix (see Notes). |

The service calls the same RPC the official `@phala/dstack-sdk` uses (`DstackClient.getQuote` sends `POST /GetQuote {"report_data": hex}` over `/var/run/dstack.sock`). It calls it directly so the code fits inside the compose file.

## Evidence So Far

Local run against `phala simulator start` (dstack simulator 0.5.3), report_data `sha256("teraan-test")`:

| Check | Result | Meaning |
|---|---|---|
| `dcap` | fail: "ISV enclave report signature is invalid" | Expected. The simulator patches report_data into a recorded quote, so Intel's signature breaks. Shows the verifier rejects a forged quote. |
| `report_data` | pass | Service passes report_data through correctly. |
| `rtmr3` | pass | Event-log replay and the runtime event digest formula match the quote. |
| `compose_hash` | fail | Expected with the simulator; its `/info` app_compose is not the one it hashed. |
| Phala verify API | `verified: false` | Phala's server agrees the simulator quote is not genuine. |

Not yet verified: the **positive** DCAP path. The genuine sample quote shipped with the simulator fails with "No matching TCB level found" because its platform is older than Intel's current TCB data. A pass needs a quote from a live CVM.

## Deploy (User Runs These)

Cost: `tdx.small` (1 vCPU, 2 GB) is **$0.058/hour** from the public `GET https://cloud-api.phala.com/api/v1/instance-types`. $5 covers about 86 hours, ignoring any disk or network charges (not checked). Stop the CVM after the demo.

```bash
cd tee/phala && npm i                        # once
npx phala login                              # device flow in the browser; no key typed in chat
npx phala deploy -n teraan-attest -c docker-compose.yml -t tdx.small --wait
npx phala cvms get teraan-attest            # note app_id and the 8080 endpoint
```

The URL has the form `https://<app_id>-8080.<gateway-name>.phala.network`. Then verify with a fresh random challenge:

```bash
npx tsx verify-quote.ts --url https://<app_id>-8080.<gateway>.phala.network --compose docker-compose.yml --phala-api
```

`ok: true` with `dcap` status `UpToDate` (or `OutOfDate` with advisories, which still means a genuine chain) is the evidence to show. No secrets are sent to Phala: the compose file has no environment variables.

To use it from the app, set `TEE_MODE=phala`, `PHALA_ATTEST_URL=<url>` and optionally `PHALA_COMPOSE_HASH=<compose-hash from the verifier>` (public values), apply the diff, and add `@phala/dcap-qvl` to the root `package.json`.

## What Is and Is Not Proven

With this service deployed and the diff applied:

- **Proven:** a genuine Intel TDX CVM, whose RTMR3 commits to exactly this compose file, produced a quote over `sha256(sessionPubKey || buyerNonce)`. The buyer's fresh nonce rules out replay of an old quote.
- **Not proven:** that the session key lives in the TEE. The service quotes any report_data it is sent, so the Vercel server (which still derives the session key from `MOCK_SEAL_KEY`) can obtain a quote for a key it holds. Seller methods, buyer inputs and the QuickJS sandbox **still run on Vercel**, and the Vercel operator can still read them. The hardware quote attests the attestation service, not the harness.
- **Not checked:** MRTD and RTMR0 to RTMR2 against a published dstack OS image, and the KMS. Use `dstack-verifier` or Phala trust-center for those.
- **Downgrade risk:** the proposed fallback silently drops to mock-only if the CVM is down. A buyer that expects a TEE should treat a missing `tdx_quote` check as a failure.

Honest pitch wording: "The session quote is now signed by Intel TDX hardware on Phala Cloud; the harness itself moving into the CVM is the next step."

## Full Harness in the CVM (live)

**[Fakta]** Deployed on 6 Dec 2026 around 06:40 WIB by the user (the deploy carries the Gemini key as an encrypted Phala env var).

- **CVM:** `teraan-harness`, app id `91d02dabbf53c8068a30976f236cfd3a777bc2ff`, `tdx.small`, dstack 0.6.5.
- **Endpoint:** `https://91d02dabbf53c8068a30976f236cfd3a777bc2ff-8080.dstack-pha1-prod5.phala.network` (`/info` is public).
- **Compose-hash:** `bd6eca919019f509dcc255e914a6076e35dd1c1f7399a012fc8ac5856f7da19a` since the self-service listing update (earlier `cb23f95e…949d`), read by the harness from its own RTMR3 event log and pinned in Vercel as `PHALA_COMPOSE_HASH`. The update kept the app id, so the derived keys (signer `0xfe77…288d`) and every sealed method stayed valid.
- **Self-service gate test (6 Dec 2026):** `npx tsx scripts/buy.ts selfstress https://teraan.vercel.app` passed 9/9 with `tdx_quote` on the new hash. Settlement `0.0.11754108@1796528651.720202079`, HCS seq 85. The method was sealed in the browser by `/app/sell`, not by the operator.
- **Keys derived inside the CVM:** signer `0xfe77740DCEd1b66B9360a9caA0Bc27BFCDFe288d`, fee payer `0x5BfC1660907d76C7681760465e9235918097e9AA` (Hedera `0.0.11754108`, created by a 20 HBAR testnet transfer from the Teraan account, [tx](https://hashscan.io/testnet/transaction/0.0.11749804@1796517347.788057731)).
- **Methods resealed** to the CVM key with `scripts/seal-cvm.ts`. All five method hashes equal the ENS `method_hash` values.
- **First deploy failed:** the start script was 152 KB and Linux refuses one argument over 128 KB (`exec /bin/sh: argument list too long`). `build.mjs` now gzips and base64-encodes the inlined files (compose 67 KB) and refuses to build over 120 KB.

| Test | Result |
|---|---|
| Local agent, sellers through a local app in CVM mode | 9/9 checks, `tdx_quote` "Intel TDX quote valid (TCB UpToDate)". Settlement `0.0.11754108@1796517939.802935006`: buyer `0.0.11749791` paid 0.3 HBAR to seller A `0.0.11749800`, network fee paid by the CVM fee payer `0.0.11754108` (mirror node). HCS seq 41 and 42. |
| Local agent, sellers through `teraan.vercel.app` (Vercel as relay) | 9/9, settlement `0.0.11754108@1796518079.391441579`. |
| Live `POST /api/agent/decide` on Vercel (buyer checks on Vercel, seller gate in the CVM) | `tdx_quote` ok, settlement `0.0.11754108@1796518115.275758184`, outcome `hold` with the default mandate. |

**[Fakta]** The settlement transaction id starts with the CVM fee payer account, so the transfer was submitted by the key that only the attested compose can derive.

**[Fakta]** Cheating-seller test in CVM mode (6 Dec 2026): the user redeployed with `SELLER_B_MODEL_OVERRIDE=gemini-3.1-flash-lite`, a model not in the stress-b ENS list. `npx tsx scripts/buy.ts stress-b https://teraan.vercel.app` failed `model_version` ("answered by gemini-3.1-flash-lite, ENS allows gemini-3.6-flash or gemini-3.5-flash-lite"), the gate refused with no settlement (`settlementTx=none`), and the rejection is HCS seq 47. Adding the env var changed the compose-hash to `e92e97ce…223e`, because Phala hashes the list of allowed env names into `app_compose`; the buyer pinned that hash for this one test only. The CVM was then redeployed without the override.

### How it was built

| Step | How it is done | File |
|---|---|---|
| One service in one CVM | esbuild bundles `tee/harness/server.ts` with the same seller gate as the app (`lib/sellers/handler.ts`). `package.json` and `package-lock.json` (sha512 integrity) and the bundle are inlined into the compose file, which runs `npm ci` then the bundle on a digest-pinned `node:22-alpine`. The inlined files are gzipped and base64-encoded so the start script stays under the 128 KB argument limit. | `tee/harness/build.mjs`, `tee/harness/docker-compose.yml` |
| Keys from the TEE | dstack `GetKey("teraan/harness/v1")`, then HKDF into the seal key (`teraan/cvm/root`), the quote and receipt signer (`teraan/cvm/signer`), and the x402 fee payer (`teraan/cvm/fee-payer`). No operator holds them. | `tee/harness/server.ts` |
| Methods sealed to the CVM | The seller fetches `/info`, then encrypts its methods to the CVM's X25519 key on its own laptop (`scripts/seal-cvm.ts`). Vercel stores and forwards only ciphertext (`tee/harness/sealed.cvm.json`). | `scripts/seal-cvm.ts`, `lib/sellers/cvm.ts` |
| Quote binds the signer | `report_data = sha256(sessionPubKey ‖ buyerNonce ‖ signer)`. The buyer pins the compose-hash read from RTMR3 (`PHALA_COMPOSE_HASH`) and always verifies the TDX quote. | `lib/harness/attest.ts`, `lib/harness/verify.ts` |
| Facilitator in the TEE | `x402Facilitator` + `ExactHederaScheme` with the CVM-derived fee payer. The CVM co-signs and submits the buyer's transfer only after the nine checks pass. The fee payer account is created by sending testnet HBAR to its EVM address. | `lib/x402/server.ts` |
| Vercel becomes a relay | With `TEE_MODE=cvm`, `app/api/sellers/[name]/*` forward to `CVM_URL` and add the sealed method. | `lib/sellers/cvm.ts` |

**[Fakta]** Local dev-mode test (no dstack socket): the gate verified the payment, ran the method, and the local facilitator settled `0.0.11749804@1796507026.773426980`. The buyer then refused the answer because the TDX quote was empty and the measurement was zero, which is the intended result outside a TEE.

**[Fakta]** Still true in CVM mode: Gemini does not sign its responses, so the model receipt proves which model the attested harness asked for and what the API reported, not what Google ran.

## Proposed `lib/harness` Change

Typechecked in a scratch copy (`tsc --noEmit` clean) and dry-run applied with `patch -p1 --dry-run`. Apply with `patch -p1 < tee/phala/harness.diff`. Summary:

- `attest.ts`: optional `tdx` field on `MockQuote`. When `TEE_MODE=phala`, `issueQuote` fetches `POST {PHALA_ATTEST_URL}/quote` with the same report_data; on failure it logs and returns the mock quote only. The mock signature does not cover `tdx`; `tdx` is verified on its own.
- `verify.ts`: new check `tdx_quote`, added only when `quote.tdx` is present. A forged or mismatched quote blocks settlement.
- `tdx.ts` (new): DCAP verify via `@phala/dcap-qvl`, report_data match, RTMR3 replay, optional `PHALA_COMPOSE_HASH` pin.

Side effects: each `verifyEvidence` call with a TDX quote fetches collateral from Phala PCCS (network, roughly 1 to 3 s, not measured). The UI must render a ninth check id `tdx_quote`.

## Notes

- `npx -y phala` fails on this machine with `ERR_PACKAGE_PATH_NOT_EXPORTED` because `phala@1.2.9` resolves `@noble/curves`/`@noble/hashes` 2.x but imports 1.x paths. `tee/phala/package.json` pins them via `overrides`, so use `npx phala` from inside `tee/phala`.
- Sources: docs.phala.com pages "Get Attestation", "Verify Your Application", "Deploy Your First CVM" (read with `phala docs read`), `@phala/dstack-sdk@0.6.0` source, `@phala/dcap-qvl@0.7.3` README and types.

## Live Deployment (6 Dec 2026, 04:08 WIB)

- **CVM:** `teraan-attest`, app id `7ba9afed390247916fa7625750f27d86b5dfe4ab`, instance `tdx.small` (1 vCPU, 2 GB), billed at `hourly_rate` 0.058 USD from `GET https://cloud-api.phala.com/api/v1/instance-types`. The charge is per hour of uptime, not per request.
- **Endpoint:** `https://7ba9afed390247916fa7625750f27d86b5dfe4ab-8080.dstack-pha1-prod9.phala.network`
- **Verification** (`npx tsx verify-quote.ts --url … --compose docker-compose.yml --phala-api`): Intel DCAP chain valid with TCB status UpToDate; report_data matches; RTMR3 replays from the event log; attested compose-hash `b8202106…7c920fd0` equals sha256 of `app_compose`, which embeds `docker-compose.yml` byte for byte; Phala's verification API returned `verified: true`.
- **Harness integration applied** (`tee/phala/harness.diff`): with `TEE_MODE=phala` every session quote carries a TDX quote over the same report_data, and the buyer runs a ninth check, `tdx_quote`. A missing quote fails that check, so a seller cannot silently fall back to the mock.
- **End-to-end:** a stress-a purchase passed all nine checks and settled on Hedera (`0.0.7162784@1796504863.623470591`).
- **Still true:** the harness itself (seller code, buyer input, sandbox, model call) runs on Vercel. The TDX quote proves a genuine TDX machine running this exact compose attested the session's report_data. It does not prove the seller code ran inside the TEE.
