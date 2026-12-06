# Teraan: Uniswap Developer Feedback

The Build with Uniswap track asks for a `FEEDBACK.md` in the public repo and a link to it in the sponsor form. This file records what we actually hit while integrating Uniswap v3 on Unichain Sepolia for Teraan. [Track rules](https://ethglobal.com/events/agenticmarkets/prizes) · [Uniswap Developer Feedback Form](https://developers.uniswap.org/hackathon-feedback)

In Teraan, Uniswap provides the LP position, the quotes and the wallet actions. The result of the Uniswap action also decides how large the Hedera trade has to be.

## What we used

| Area | Package, version, network or pool | Result and code location |
|---|---|---|
| Reading an LP position | Uniswap v3 `NonfungiblePositionManager.positions`, pool `slot0`, WETH/USDC 0.3% on Unichain Sepolia (pool `0x8F46…B34e`) | Works. `lib/uniswap/unichain.ts` (`poolState`, `readPosition`) |
| Quotes across sizes | `QuoterV2.quoteExactInputSingle`, laddered sizes | Works. Used to see how much can be sold within the owner's slippage limit. `lib/uniswap/unichain.ts` (`quoteUsdcToWeth`, `quoteWethToUsdc`) |
| Executing an approved action | `decreaseLiquidity` + `collect`, then `SwapRouter02.exactInputSingle` with a minimum output; range reset with close + `mint` | Works, with the workarounds below. `lib/uniswap/unichain.ts` (`reduceUsdcOnUniswap`, `rerangePosition`, `swapWethForUsdc`) |
| Using the action's result for the next decision | Amounts read from receipt events, then the Hedera leg is sized from them | Works. `lib/agent/*` |

## Feedback log

| Date (WIB) | Feature and scenario | What helped or got in the way | Expected vs actual | Repro, workaround, suggestion | Commit or evidence |
|---|---|---|---|---|---|
| 6 Dec 2026 02:29 | Minting a v3 WETH/USDC 0.3% position on Unichain Sepolia through `NonfungiblePositionManager` | The factory, QuoterV2 and position manager addresses from the Uniswap docs matched the contracts on chain. SwapRouter02 `0xd1AAE…B166` was not on the page we used, so we verified it through `factory()` and `WETH9()`. | Expected: mint right after approve. Actual: simulating `mint` reverted `STF` even though the approve was confirmed. | The public RPC `sepolia.unichain.org` is load balanced, so the node answering `eth_estimateGas` can be a block behind. Workaround: retry the simulation a few times with a 3 second delay. Suggestion: mention this in the testnet docs, or offer a consistent RPC endpoint. | `scripts/uniswap/setup.ts` · [mint](https://sepolia.uniscan.xyz/tx/0x8e0bb69be342702f99899194ec9d094b5347fc8400955838bfd09d482f47135c) |
| 6 Dec 2026 02:30 | Reading the position right after mint, then remove liquidity + swap | `positions(tokenId)` reverted `Invalid token ID` a few seconds after the mint was confirmed, and the swap after `collect` reverted `STF`. Both succeeded on retry. | The token ID from the simulation happened to match the minted one, but that is not guaranteed. We switched to the ERC-721 `Transfer` log in the receipt. | Suggestion for the docs: a mint example that takes `tokenId` from the event, not from the simulated return value. | `lib/uniswap/unichain.ts` (`withLagRetry`) · [remove](https://sepolia.uniscan.xyz/tx/0x69d4ccafdef07a23f846978ce3ed62a49831e3da540d9da7a75983df23f0bc1b) · [swap](https://sepolia.uniscan.xyz/tx/0x02b20afc5930deb4575cd981c025664e0f1c89f60e6da5fe45a160fc4d1664a4) |
| 6 Dec 2026 02:28 | Testnet WETH/USDC pool price | Pool `0x8F46…B34e` sits at tick 173236, about 29,978 USDC per WETH, with little active liquidity. A 0.1 WETH quote returns only about 2,371 USDC. | Testnet prices are far from market prices, so our demo calls the amounts "testnet units". The pool is still useful for a demo because its slippage is real and shows up in laddered quotes. | Suggestion: a maintained list of testnet pools with reasonable liquidity would make realistic demos easier. | `scripts/uniswap/read.ts` |
| 6 Dec 2026 02:39 | `exactInputSingle` on SwapRouter02 right after `decreaseLiquidity` + `collect` | The transaction was mined but failed with `OutOfGas` (gas limit 124,115, used 122,677). The trace shows the pool had already sent WETH and received USDC, then ran out of gas at the end of the callback. | Expected: viem's gas estimate is enough. Actual: the estimate came from a node that was behind (before `collect`), so it was too low. | Workaround: explicit gas limits of 400,000 for swaps and 500,000 for the LP multicall. Suggestion: the Unichain docs could recommend a gas buffer on testnet. | [failed tx](https://sepolia.uniscan.xyz/tx/0x9263e5ee482b7bd5df7ba7b54510ac54f1f67f2af74f5c736eb3f799924f0e97) · commit `fix(uniswap): explicit gas limits` |
| 6 Dec 2026 03:48 | LP range reset: `decreaseLiquidity` + `collect`, then `mint` | The close transaction succeeded, but reading `balanceOf` at that block right after failed with "Requested resource not found" from the public Unichain Sepolia RPC. We continued the mint by reading amounts from the `Collect` event in the receipt. `eth_getLogs` also rejected a 3,000 block range (status 400), so the search is split into 450 block chunks. | Take amounts from receipt events, not from balances, whenever the next transaction depends on them. | Suggestion: document the `eth_getLogs` range limit of the public RPC. | [close](https://sepolia.uniscan.xyz/tx/0xfeb351b5a71402b05e08d0e4696013ff7c176a5f97b514cf66edad7f702c3e9c), [mint](https://sepolia.uniscan.xyz/tx/0x92141055f16828a866589ffb1bcf16d7dc6b5bde1dc3a806233c23cbfc7d24e7) |

## Feedback on the track itself

The prize page could state the requirements and the judging criteria more explicitly. It was not clear how much weight goes to depth of integration versus product usefulness, whether testnet-only projects are judged the same as mainnet ones, or whether v3 integrations count equally with v4 hooks. A short rubric (for example criteria and their weights) and one or two examples of what a strong submission looks like would help builders aim their work.

## Before submitting the form

- [x] Summarize what helped and what got in the way, from the log above.
- [x] Link the integration code and contracts from the [README](README.md).
- [ ] Put the public URL of this file in the [sponsor form](https://developers.uniswap.org/hackathon-feedback).
