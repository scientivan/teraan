// Public snapshot of both chains: balances, the Uniswap LP position, and quotes at several sizes.
// Everything here is public data; nothing private leaves the wallet.
import { randomUUID } from "node:crypto";
import type { Hex } from "viem";
import { HEDERA_TESTNET } from "../networks";
import { quoteLadder, tokenBalance } from "../hedera/saucerswap";
import { accountIdFor } from "../hedera/client";
import { erc20, quoteUsdcToWeth, readPosition, uniPublic } from "../uniswap/unichain";
import { UNICHAIN_SEPOLIA as U } from "../networks";
import type { Snapshot } from "./types";

export const HEDERA_SIZES = [1, 5, 10, 20, 30];
export const UNISWAP_SIZES = [1, 10, 25, 50, 100, 150];

async function hbarBalance(accountId: string): Promise<number> {
  const r = await fetch(`${HEDERA_TESTNET.mirrorNode}/accounts/${accountId}`);
  const j = (await r.json()) as { balance?: { balance?: number } };
  return (j.balance?.balance ?? 0) / 1e8;
}

export async function takeSnapshot(cfg: { buyerEvm: Hex; uniWallet: Hex; tokenId: bigint }): Promise<Snapshot> {
  const account = await accountIdFor(cfg.buyerEvm);
  const [usdcRaw, hbar, ladderRaw, pos, walletUsdcRaw, uniLadder, block] = await Promise.all([
    tokenBalance("USDC", cfg.buyerEvm),
    hbarBalance(account),
    quoteLadder("USDC", "WHBAR", HEDERA_SIZES.map((s) => BigInt(s * 1e6))),
    readPosition(cfg.tokenId),
    uniPublic().readContract({ address: U.usdc as Hex, abi: erc20, functionName: "balanceOf", args: [cfg.uniWallet] }),
    quoteUsdcToWeth(UNISWAP_SIZES),
    uniPublic().getBlockNumber(),
  ]);
  const usdcToHbar = ladderRaw.map((q, i) => ({ in: HEDERA_SIZES[i], out: Number(q.amountOut) / 1e8 })).filter((q) => q.out > 0);
  return {
    id: randomUUID(),
    takenAt: new Date().toISOString(),
    hedera: { account, evm: cfg.buyerEvm, usdc: Number(usdcRaw) / 1e6, hbar, usdcToHbar, hbarPerUsdc: usdcToHbar[0]?.out ?? 0 },
    unichain: {
      block: block.toString(), tokenId: cfg.tokenId.toString(), wallet: cfg.uniWallet, walletUsdc: Number(walletUsdcRaw) / 1e6,
      lp: pos.lp, lpUsdc: pos.amounts.usdc, lpEth: pos.amounts.eth, usdcToWeth: uniLadder,
    },
  };
}
