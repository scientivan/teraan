# Teraan

Teraan is a marketplace where AI agents buy expertise they can verify before they pay. The first catalog is DeFi risk. A wallet agent watches a mandate (for example "keep my USDC exposure under 230 units if ETH moves 20%"), tries to decide from public data, and buys an answer only when the answer could change what it does. The fee settles over x402 on Hedera **only after** the answer's proof checks pass. Sellers are listed and governed through ENS. Actions run on Uniswap (Unichain Sepolia) and SaucerSwap (Hedera testnet) after the user approves. A third goal repays a real Morpho Blue loan on Unichain Sepolia.

The name comes from *tanda tera*, the Indonesian stamp that certifies a scale was checked.

- **Live app:** https://teraan.vercel.app (testnet only)
- **Public decision log:** Hedera topic [`0.0.11750452`](https://hashscan.io/testnet/topic/0.0.11750452)
- **ENS root:** `teraan.eth` on Sepolia, resolver [`0x2941…9485`](https://sepolia.etherscan.io/address/0x294167d434Fd980d9520C974b274C1bf83bF9485)
- **License:** MIT

Everything here runs on testnets. "Units" are testnet USDC, not money.

## What a judge can check in five minutes

1. Open `/app` (Portfolio). It reads a real Hedera USDC balance and a real Uniswap v3 LP position on Unichain Sepolia.
2. Select **Limit Exposure** in Portfolio. In [Agent](https://teraan.vercel.app/app/agent), continue with the goal, choose the 230 USDC example or write your own instruction, then draft and confirm the mandate.
3. Choose **Run the agent** to see its public estimate, the question it considers paying for, which ENS sellers qualify, and any purchase and proof checks. Then choose **Review the plan** to see its proposed trades. The public verdicts appear in the HCS topic above.
4. Execution from Teraan’s testnet accounts requires the operator passcode. Open **Wallet Receipts** from the wallet menu or use the earlier testnet receipts below. For wallet signing, see [Use your own wallet](#use-your-own-wallet).
5. The 185 USDC example with 0.3% slippage was used in a recorded run that bought a stress test and an exit plan. The 350 USDC example was used in a run where the public estimate was sufficient. See [Evaluation](docs/EVALUATION.md) for the recorded conditions and results.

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
| **Hedera** (Smartest DeFi Agent) | `lib/agent/*` decisions, `lib/x402/*` and `lib/sellers/handler.ts` x402 gate, `lib/buyer/purchase.ts` buyer, `lib/hedera/saucerswap.ts` SaucerSwap V2 quotes and swaps, `lib/hedera/hcs.ts` decision log | [HEDERA.md](HEDERA.md) |
| **ENS** (ENSv2 + AI agents) | `lib/ens/*` listings and EIP-712 proofs, `scripts/ens/records.ts` publish, `scripts/ens/revoke.ts` permission test, `lib/agent/market.ts` market rules | [ENS.md](ENS.md) |
| **Uniswap** | `lib/uniswap/unichain.ts` position reads, QuoterV2 ladders, remove liquidity + swap with minimum output, range reset; `lib/agent/rerange.ts` LP range goal; `lib/agent/repay.ts` and `lib/uniswap/morpho.ts` loan repayment that swaps WETH only for the shortfall | [FEEDBACK.md](FEEDBACK.md), receipts below |

Selected receipts:

| What | Link |
|---|---|
| Agent execution, Uniswap remove + swap | [0x28c0…034a](https://sepolia.uniscan.xyz/tx/0x28c097026a3ff9c40db5f1e44708356735a953bcd84df312bfcaf175083c034a), [0xe686…7729](https://sepolia.uniscan.xyz/tx/0xe686432477e899b6c5eeb3be9874c157d15253ee324d2d1f983498b1cabc7729) |
| Same run, SaucerSwap leg sized from the Uniswap result | [0x0201…7340](https://hashscan.io/testnet/tx/0x0201d9c5773d8f35b0c9a89a7cfd3a091521f05a33ed97efbe98447d79167340) |
| LP range reset from the app (position #418396 to #418397) | [close](https://sepolia.uniscan.xyz/tx/0x3cee459cd44d4314a5b3740f1dff738e41f02c6d9d91d84aa6d667e139e4884b), [mint](https://sepolia.uniscan.xyz/tx/0xfdd8b39b4d73d25b280e7205fadf1da2a9dc7bca109f3edd321d8a757dc1ddcc), HCS seq 40 |
| ENS revoke, the agent switches seller | [revoke](https://sepolia.etherscan.io/tx/0x140897b4e2dc5b3aeea4d95ed4989ba67adeb4d72ef8924344f59e444079d217) and four more steps in [ENS.md](ENS.md) |
| Loan repayment: Uniswap WETH to USDC for the shortfall, then Morpho repay, debt 5 to 0 USDC | [swap](https://sepolia.uniscan.xyz/tx/0xc7783f3ddf6d9eb1058e8fe254476060019de2bc637bbd625c08726f06f3a732), [repay](https://sepolia.uniscan.xyz/tx/0xccc4821caa2111baae06eee6adb3165ddba5966a293f6536c9a239817ad21942), HCS seq 61 |
| Lost-response retry, one payment only | Hedera tx `0.0.7162784@1796507308.182524012` (one SUCCESS on the mirror node) |

## TEE status

The live app runs in **Phala CVM mode** since 6 Dec 2026. Evidence (CVM endpoint, compose-hash, settlements paid by the CVM fee payer) is in [docs/PHALA_TEE.md](docs/PHALA_TEE.md). Two modes exist in the code:

- **Phala CVM mode** (`TEE_MODE=cvm`). The seller gate, the sealed methods, the Gemini call and an x402 facilitator run inside one Intel TDX CVM on Phala Cloud (`tee/harness/`). Every key is derived inside the CVM from dstack `GetKey`. Each session quote carries a TDX quote whose report data binds the session key, the buyer nonce and the signer, and the buyer pins the compose hash. The Vercel app only forwards ciphertext.
- **Mock mode.** The same gate runs in the Next.js app with software keys. The code path and checks are the same, but there is no hardware guarantee. Limits are listed in [docs/MOCK_TEE.md](docs/MOCK_TEE.md).

Gemini does not issue signed receipts. The "model receipt" is signed by the harness key, so it proves which model the harness called, not what Google ran.

## Evaluation

`eval/run.ts` replays 40 frozen test episodes (real hourly ETH prices, generated positions and mandates) under four policies. The v3 test split was frozen before the gas-aware policy was tuned (`eval/test-manifest-v3.json`), and it ran once (`eval/results/v3-c49dd15-test.json`).

| Policy | Over the limit | Handed back | Oversold units | Missed a required scenario | Fees HBAR | Total cost, units |
|---|---|---|---|---|---|---|
| Standalone, public data only | 2/40 | 20/40 | 923.21 | 0 | 0 | 11.68 |
| Fixed purchase, always stress-a | 2/40 | 6/40 | 0 | 7 | 12 | 27.98 |
| Teraan rules | 2/40 | 6/40 | 0 | 0 | 14.3 | 29.37 |
| Teraan with Gemini proposer | 2/40 | 6/40 | 0 | 0 | 14.3 | 29.37 |

Honest reading, with the details in [docs/EVALUATION.md](docs/EVALUATION.md):

- Buying a verified answer cuts the hand-backs from 20 to 6 and removes the overselling.
- Teraan's trades cost less than fixed purchase (6.49 against 8.78 units). It skipped one purchase where public data was enough, and in one episode bought an exit plan that moved the trade from Hedera to Uniswap.
- Teraan still costs 1.39 units more in total. Its fees are higher because it buys the path test when the mandate requires it, which fixed purchase skips in 7 episodes. "Cheaper than a fixed purchase" is not proven.
- The wallet's own method is deliberately simple (a linear LP estimate and only the Uniswap sizes it was quoted). Sellers earn their fee with a better method, not with private data.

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
npx tsx scripts/demo/reset.ts --dry       # check that the three demo presets still branch
npx tsx scripts/test/guards.ts <run.json> # deadline, stale quote, notify-only guards
npx tsx scripts/ens/revoke.ts             # ENS permission test on Sepolia
npx tsx eval/run.ts v3 test               # replay (needs MOCK_SEAL_KEY to open seller methods)
npx tsx scripts/morpho/reborrow.ts        # reopen the demo Morpho loan after a repayment
npx tsx scripts/test/sell-e2e.ts <label>  # publish and verify a seller listing as a wallet would
npx tsx eval/run.ts pick-fixed            # dev-only choice of the fixed seller
node tee/harness/build.mjs                # rebuild the CVM compose file
```

### Use your own wallet

Press **Your wallet** in the header (MetaMask, Rabby, or any injected EVM wallet). The app reads every connected account and looks for three things: a Hedera testnet account with USDC, a Uniswap v3 USDC/WETH 0.3% position on Unichain Sepolia, and an open Morpho loan in the test market. When it finds them, Portfolio, the agent, and the repay and LP range goals work on that wallet.

The server never holds your key. It builds each transaction, your wallet signs and sends it, and the server checks the receipt (status and sender) before it builds the next one. A rejected or pending transaction stops the flow, and **Continue** resumes without sending anything twice. The wallet adds or switches to Unichain Sepolia (1301) and Hedera testnet (296) when needed.

The mandate page also sets which balances count toward the cap (Hedera, Unichain wallet, Uniswap LP), which networks the agent may trade on, and which connected account and LP position it works on. The server checks every plan against these (`accounts_allowed` and `allowed_actions` in `lib/agent/guard.ts`) before anything is signed.

Tested by hand on 6 Dec 2026 with Rabby on `localhost`: fee account funded from the wallet, a `repay.teraan.eth` answer paid from it, then a Uniswap swap ([`0xf17f…81e4`](https://sepolia.uniscan.xyz/tx/0xf17fbdcff121e13255b1dfc9b4a624ec46867dc08e6406f605b611a44f1281e4)) and a full Morpho repayment ([`0xa82e…20ba`](https://sepolia.uniscan.xyz/tx/0xa82ed9491b656efa4362187601eb25a77e1d9d0cfdbed876c55c860a978920ba)) signed in the wallet. Debt read back as 0. The same flows are also covered by scripts that sign exactly as a wallet would (`scripts/test/wallet-e2e.ts`, `repay-wallet-e2e.ts`, `rerange-wallet-e2e.ts`, `fee-e2e.ts`).

### Pay for answers from your wallet

x402 on Hedera needs a native Hedera signature from the account that pays, and browser wallets cannot produce one. So the wallet funds a fee account instead of signing each payment:

1. The wallet signs a plain message once. From it the server derives a fee account for that wallet and mandate (`lib/wallet/fee.ts`).
2. The wallet sends the session budget in HBAR to that account on Hedera testnet.
3. Each answer is paid from the fee account, and never more than the mandate's per-answer and per-session limits.
4. **Return unspent HBAR** sends the balance, minus a 0.01 HBAR network fee reserve, back to the wallet's Hedera account.

Plainly: the money is yours, but the app signs the payments from the fee account. Without a fee account, answers are paid by the app's demo buyer account.

### Run the agent on a schedule

The agent page can run the mandate every 15, 30, 60 or 180 minutes until the mandate's horizon ends. Each run reads fresh data and checks the trigger; it never sends a trade, so a plan still waits for your approval.

- Schedules are stored encrypted on a private Hedera topic (`lib/scheduler/store.ts`), so no database is needed.
- A GitHub Actions cron (`.github/workflows/scheduler.yml`) calls `/api/scheduler/tick` every 15 minutes with a shared secret, and at most three due schedules run per tick. GitHub can delay scheduled runs by several minutes.
- A schedule needs a fee account (answers are paid from it) or the demo passcode.

### Sell a method

[Sell a Method](https://teraan.vercel.app/app/sell) guides sellers through the name, description, category, ENS name, method, price and payout, and final review.

1. The category loads a starter method, one function `run(input)` returning `{ result, explainPrompt }`. **Test on sample input** runs it in the browser.
2. The browser encrypts the method to the CVM’s public key. Hedera stores the ciphertext, and ENS stores the method hash.
3. The wallet signs the listing, including its display name and description, using [the EIP-712 v2 schema](lib/ens/listing-request.ts). [The publish flow](lib/ens/publish.ts) recovers the seller address and writes the signed listing to ENS. The display name uses `teraan.title`, and the description uses the standard ENS `description` record.
4. The verifier checks the listing with a separate key before marking it active. [Market](app/app/market/page.tsx) shows the catalog, and [Your Methods](app/app/sell/listings/page.tsx) filters it by the connected wallet’s `teraan.seller` record. Older listings use their ENS label and any summary already stored in ENS.

The operator holds the ENSv2 resolver permissions for individual text record keys. The earlier Rabby publish is documented in [ENS.md](ENS.md). The display metadata was checked with a local signature and a read of existing Sepolia records. A new Sepolia publish is still pending.

Limits, stated plainly:

- A self-service listing can be bought only after the CVM runs a build that knows the self-service gate (`node tee/harness/build.mjs`, then redeploy).
- If one of the three positions is missing, the app says which one and keeps using the demo wallets.
- The "contracts the agent may touch" list in the mandate is fixed in code. It is shown, not editable.

To try it with the demo assets, import the demo testnet keys from your own `.env.local` into MetaMask yourself. Never paste real keys anywhere.

Seller method sources (`sellers/*.js`) are private to the seller and are not in the repo. The repo carries them sealed (`lib/harness/sealed.generated.json`, `tee/harness/sealed.cvm.json`), and ENS publishes their hashes.

## Related work

[Assay](https://ethglobal.com/showcase/assay-26egq) (ETHGlobal Lisbon 2026) checks public claims after a response through challenge, bond and slash. Teraan checks the method and model before the fee moves, so a buyer never pays for an answer that fails its proofs. No Assay code is used here.

## New work and reuse

All code in this repo was written during the event (history starts on 6 Dec 2026). Reused pieces are open-source libraries pinned in `pnpm-lock.yaml`: viem, `@x402/core` and `@x402/hedera`, `@hashgraph/sdk`, quickjs-emscripten, `@phala/dcap-qvl`, `@google/genai`, Next.js, lucide-react. Contract addresses for SaucerSwap, Uniswap, ENSv2 and Bonzo were read and checked on chain. The Morpho Blue market on Unichain Sepolia runs Teraan's own deployment of the official Morpho Blue code (commit `e9df9fb`), because Morpho has no deployment there. Its oracle (`contracts/src/UniswapSpotOracle.sol`) reads the Uniswap pool's spot price, which can be moved within a block, so it is for testnet only. Addresses are in `deployments/unichain-morpho.json`.

AI assistance is disclosed in [AI_USAGE.md](AI_USAGE.md).

## Documents

- [PRODUCT.md](PRODUCT.md) product design (Indonesian)
- [HEDERA.md](HEDERA.md), [ENS.md](ENS.md), [FEEDBACK.md](FEEDBACK.md) partner evidence
- [docs/EVALUATION.md](docs/EVALUATION.md) acceptance matrix and eval
- [docs/PHALA_TEE.md](docs/PHALA_TEE.md), [docs/MOCK_TEE.md](docs/MOCK_TEE.md) TEE
- [DEMO.md](DEMO.md) video script
