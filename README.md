# Teraan

Teraan is a marketplace where AI agents buy expertise they can verify before they pay. The first catalog is DeFi risk. A wallet agent watches a mandate (for example "keep my USDC exposure under 230 units if ETH moves 20%"), tries to decide from public data, and buys an answer only when the answer could change what it does. The fee settles over x402 on Hedera **only after** the answer's proof checks pass. Sellers are listed and governed through ENS. Actions run on Uniswap (Unichain Sepolia) and SaucerSwap (Hedera testnet) after the user approves.

The name comes from *tanda tera*, the Indonesian stamp that certifies a scale was checked.

- **Live app:** https://teraan.vercel.app (testnet only)
- **Public decision log:** Hedera topic [`0.0.11750452`](https://hashscan.io/testnet/topic/0.0.11750452)
- **ENS root:** `teraan.eth` on Sepolia, resolver [`0x2941…9485`](https://sepolia.etherscan.io/address/0x294167d434Fd980d9520C974b274C1bf83bF9485)
- **License:** MIT

Everything here runs on testnets. "Units" are testnet USDC, not money.

## What a judge can check in five minutes

1. Open `/app` (Portfolio). It reads a real Hedera USDC balance and a real Uniswap v3 LP position on Unichain Sepolia.
2. Open `/app/mandate`, pick the preset **"Demo, hard case"**, confirm.
3. Open `/app/agent`, press **Run agent**. You will see the public plan, the question worth paying for, the ENS market with refused sellers and the reason, the x402 purchase with nine proof checks, and the final plan. The verdicts land on the HCS topic above.
4. Execution needs a demo passcode, so the public app cannot spend the demo wallets. Receipts from earlier executions are linked below.
5. Pick the preset **"Demo, public data is enough"** and run again. The agent holds without buying anything.

## Architecture

```text
 wallet agent (lib/agent)                      sellers (ENS listings *.teraan.eth)
 ─────────────────────────                     ────────────────────────────────────
 snapshot  Hedera + Unichain reads             ENS text records: endpoint, method hash,
 policy    public bounds, "is an answer           model, price, payTo, status, proof
           worth buying?"                       verifier signs status+proof (EIP-712),
 market    resolve ENS, refuse revoked,           seller cannot mark itself verified
           stale-proof, too-slow sellers
 purchase  x402 exact on hedera:testnet  ───►  seller gate (lib/sellers/handler.ts)
           buyer checks 9 proofs             1. verify payment (not settled yet)
                                             2. run sealed method in QuickJS sandbox
 plan      exact LP math on the answer       3. Gemini explains, model receipt signed
 approve   user + passcode                   4. check evidence, settle only if all pass
 execute   Uniswap remove+swap, SaucerSwap   (runs in the Next.js app today, or inside
 log       HCS verdicts, no private data      a Phala TDX CVM, see "TEE status")
```

The decision numbers come from code (`lib/agent/policy.ts`), not from the model. Gemini explains decisions and drafts mandates from a sentence. In `teraan_ai` mode Gemini proposes purchases and plans, and `lib/agent/proposer.ts` accepts them only inside the same rules.

### How the agent decides to buy

`lib/agent/decide.ts`, in order:

1. Take a snapshot and compute public bounds on exposure under the mandate's ETH shocks (`publicExposureBounds`). The upper bound treats the LP linearly, so it is safe but loose.
2. Build the plan for both ends. If both ends lead to the same action, buy nothing ("Public data is enough").
3. Otherwise ask the ENS market for a `stress_test` seller (`lib/agent/market.ts`). A seller is refused if its status is not active, its verifier proof is missing or stale, it does not cover a required scenario, its price breaks the per-call or per-session budget, or its answer would arrive after the decision deadline.
4. Reserve the price, buy over x402, and check nine proofs on the answer (`lib/harness/verify.ts`): session quote signature, buyer nonce binding, harness measurement, TDX quote when the CVM is used, executed method hash equals the ENS method hash, model equals the ENS model, model receipt signature, receipt binds the session, ENS status and proof.
5. Plan on the verified answer with exact LP math, then apply the mandate's limits (max sell, slippage, tolerance, allowed actions). If the plan does not fit, hand it back to the user.
6. On approval, execute the Uniswap leg first, re-read the result, and size the Hedera leg from what actually happened.

Budget states are `reserved`, `paid` and `released`. If a purchase response is lost after the payment was signed, the agent checks the payment transaction on the mirror node and retries the same session once. The seller keeps per-session idempotency, so the retry cannot settle twice.

## Partner integrations

| Track | Where in the code | Evidence |
|---|---|---|
| **Hedera** (Smartest DeFi Agent) | `lib/agent/*` decisions, `lib/x402/*` and `lib/sellers/handler.ts` x402 gate, `lib/buyer/purchase.ts` buyer, `lib/hedera/saucerswap.ts` SaucerSwap V2 quotes and swaps, `lib/hedera/hcs.ts` decision log, `lib/hedera/bonzo.ts` Bonzo reads | [HEDERA.md](HEDERA.md) |
| **ENS** (ENSv2 + AI agents) | `lib/ens/*` listings and EIP-712 proofs, `scripts/ens/records.ts` publish, `scripts/ens/revoke.ts` permission test, `lib/agent/market.ts` market rules | [ENS.md](ENS.md) |
| **Uniswap** | `lib/uniswap/unichain.ts` position reads, QuoterV2 ladders, remove liquidity + swap with minimum output, range reset; `lib/agent/rerange.ts` LP range goal | [FEEDBACK.md](FEEDBACK.md), receipts below |

Selected receipts:

| What | Link |
|---|---|
| Agent execution, Uniswap remove + swap | [0x28c0…034a](https://sepolia.uniscan.xyz/tx/0x28c097026a3ff9c40db5f1e44708356735a953bcd84df312bfcaf175083c034a), [0xe686…7729](https://sepolia.uniscan.xyz/tx/0xe686432477e899b6c5eeb3be9874c157d15253ee324d2d1f983498b1cabc7729) |
| Same run, SaucerSwap leg sized from the Uniswap result | [0x0201…7340](https://hashscan.io/testnet/tx/0x0201d9c5773d8f35b0c9a89a7cfd3a091521f05a33ed97efbe98447d79167340) |
| LP range reset from the app (position #418396 to #418397) | [close](https://sepolia.uniscan.xyz/tx/0x3cee459cd44d4314a5b3740f1dff738e41f02c6d9d91d84aa6d667e139e4884b), [mint](https://sepolia.uniscan.xyz/tx/0xfdd8b39b4d73d25b280e7205fadf1da2a9dc7bca109f3edd321d8a757dc1ddcc), HCS seq 40 |
| ENS revoke, the agent switches seller | [revoke](https://sepolia.etherscan.io/tx/0x140897b4e2dc5b3aeea4d95ed4989ba67adeb4d72ef8924344f59e444079d217) and four more steps in [ENS.md](ENS.md) |
| Lost-response retry, one payment only | Hedera tx `0.0.7162784@1796507308.182524012` (one SUCCESS on the mirror node) |

## TEE status

The live app runs in **Phala CVM mode** since 6 Dec 2026. Evidence (CVM endpoint, compose-hash, settlements paid by the CVM fee payer) is in [docs/PHALA_TEE.md](docs/PHALA_TEE.md). Two modes exist in the code:

- **Phala CVM mode** (`TEE_MODE=cvm`). The seller gate, the sealed methods, the Gemini call and an x402 facilitator run inside one Intel TDX CVM on Phala Cloud (`tee/harness/`). Every key is derived inside the CVM from dstack `GetKey`. Each session quote carries a TDX quote whose report data binds the session key, the buyer nonce and the signer, and the buyer pins the compose hash. The Vercel app only forwards ciphertext.
- **Mock mode.** The same gate runs in the Next.js app with software keys. The code path and checks are the same, but there is no hardware guarantee. Limits are listed in [docs/MOCK_TEE.md](docs/MOCK_TEE.md).

Gemini does not issue signed receipts. The "model receipt" is signed by the harness key, so it proves which model the harness called, not what Google ran.

## Evaluation

`eval/run.ts` replays 40 frozen test episodes (real hourly ETH prices, generated positions and mandates) under four policies. The test split was frozen before tuning (`eval/test-manifest-v2.json`).

| Policy | Over the limit | Handed back | Oversold units | Answer missed a required scenario | Fees HBAR |
|---|---|---|---|---|---|
| Standalone, public data only | 4/40 | 18/40 | 1094.93 | 0 | 0 |
| Fixed purchase, always stress-a | 2/40 | 5/40 | 0 | 12 | 12 |
| Teraan rules | 2/40 | 5/40 | 0 | 0 | 16.8 |
| Teraan with Gemini proposer | 2/40 | 5/40 | 0 | 0 | 16.3 |

Honest reading, with the details in [docs/EVALUATION.md](docs/EVALUATION.md):

- Buying a verified answer cuts the hand-backs from 18 to 5 and removes the overselling.
- Teraan and fixed purchase reach the same plans. Teraan pays more because it buys the path test when the mandate requires it, which fixed purchase skips in 12 episodes.
- With gas measured on real receipts, a SaucerSwap swap through the JSON-RPC relay costs about 1.67 HBAR, far above the 0.02 units assumed earlier. That changes total costs a lot (`eval/results/v2-5b17ee2-test-gas.json`). The eval does not yet prove "buy only when needed", because the public bound almost always leaves the plan open.

## Run it locally

Requirements: Node 24 (see `engines`), pnpm 10.18.

```bash
pnpm install
cp .env.example .env.local   # testnet keys only
pnpm dev                     # http://localhost:3000
```

Useful scripts:

```bash
npx tsx scripts/agent.ts --cap=230        # one agent run from the terminal
npx tsx scripts/demo/reset.ts --dry       # check that both demo presets still branch
npx tsx scripts/test/guards.ts <run.json> # deadline, stale quote, notify-only guards
npx tsx scripts/ens/revoke.ts             # ENS permission test on Sepolia
npx tsx eval/run.ts v2 test               # replay (needs MOCK_SEAL_KEY to open seller methods)
npx tsx eval/run.ts pick-fixed            # dev-only choice of the fixed seller
node tee/harness/build.mjs                # rebuild the CVM compose file
```

Seller method sources (`sellers/*.js`) are private to the seller and are not in the repo. The repo carries them sealed (`lib/harness/sealed.generated.json`, `tee/harness/sealed.cvm.json`), and ENS publishes their hashes.

## Related work

[Assay](https://ethglobal.com/showcase/assay-26egq) (ETHGlobal Lisbon 2026) checks public claims after a response through challenge, bond and slash. Teraan checks the method and model before the fee moves, so a buyer never pays for an answer that fails its proofs. No Assay code is used here.

## New work and reuse

All code in this repo was written during the event (history starts on 6 Dec 2026). Reused pieces are open-source libraries pinned in `pnpm-lock.yaml`: viem, `@x402/core` and `@x402/hedera`, `@hashgraph/sdk`, quickjs-emscripten, `@phala/dcap-qvl`, `@google/genai`, Next.js, lucide-react. Contract addresses for SaucerSwap, Uniswap, ENSv2 and Bonzo were read and checked on chain.

AI assistance is disclosed in [AI_USAGE.md](AI_USAGE.md).

## Documents

- [PRODUCT.md](PRODUCT.md) product design (Indonesian)
- [HEDERA.md](HEDERA.md), [ENS.md](ENS.md), [FEEDBACK.md](FEEDBACK.md) partner evidence
- [docs/EVALUATION.md](docs/EVALUATION.md) acceptance matrix and eval
- [docs/PHALA_TEE.md](docs/PHALA_TEE.md), [docs/MOCK_TEE.md](docs/MOCK_TEE.md) TEE
- [DEMO.md](DEMO.md) video script
