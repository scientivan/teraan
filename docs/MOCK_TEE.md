# Mock TEE: What Is Real and What Is Simulated

**Update, 6 Dec 2026.** Each session quote now also carries a real Intel TDX quote from a Phala Cloud CVM, checked by the buyer as a ninth check (`tdx_quote`). A second mode (`TEE_MODE=cvm`) moves the whole seller gate, the sealed methods, the Gemini call and the x402 facilitator into the CVM, with every key derived inside it (`tee/harness/`). In that mode the gaps below no longer apply, except the one about model receipts. Since 6 Dec 2026 the live app runs in that CVM mode, with evidence in [PHALA_TEE.md](PHALA_TEE.md). This page describes the mock mode, which stays as the local and fallback path.

**[Fakta]** Teraan does not run inside a hardware TEE yet. We found no TEE service usable for free within the hackathon, so the harness runs on an ordinary server and a software key stands in for the hardware root of trust. Everything around that key is built to the shape of a real TEE flow, so replacing the mock means replacing one file (`lib/harness/attest.ts`).

## What the Mock Does

| Real TEE step | Teraan mock | File |
|---|---|---|
| Hardware quote over the booted image | Quote signed by mock root `0x267CDC21bEBB12C9151521f376d88B371e6E0B44` over a measurement of the harness source | `lib/harness/attest.ts`, `scripts/measure.ts` |
| `report_data` binds the session key to the client | `sha256(sessionPubKey ‖ buyerNonce)`, checked by the buyer | `lib/harness/verify.ts` |
| Input encrypted to an enclave key | X25519 + AES-256-GCM to the attested session key | `lib/harness/crypto.ts` |
| Seller code sealed to the enclave | Seller methods stored only as AES-GCM ciphertext in the repo; plaintext never committed | `scripts/seal.ts`, `lib/harness/sealed.generated.json` |
| Isolated execution | QuickJS WebAssembly sandbox with no network, no filesystem, a memory cap, and a 5 s deadline | `lib/harness/sandbox.ts` |
| Confidential AI model receipt | Receipt signed by the mock root over the model version the Gemini API reports (`response.modelVersion`) and hashes of the request and response | `lib/harness/attest.ts` |

## What the Mock Does Not Prove

- **[Fakta]** The server operator holds `MOCK_ATTEST_ROOT_KEY` and `MOCK_SEAL_KEY`. That operator could read the seller methods and sign any quote. A hardware TEE removes this trust; the mock does not.
- **[Fakta]** The model receipt repeats what the Gemini API reports. It does not prove what ran inside Google.
- **[Inferensi]** What the demo does prove is the payment logic: the x402 fee settles only when every check passes, and a changed model or method stops settlement. That logic stays the same with a real TEE.

## Path to a Real TEE

**[Inferensi]** Run the same harness in a Phala dstack CVM, replace `issueQuote` with the dstack TDX quote, check it with a DCAP verifier, and take the measurement from RTMR3 instead of `scripts/measure.ts`. For model receipts, use a confidential inference provider that signs its responses.
