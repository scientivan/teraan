// First DeFi action on Hedera testnet: quote a ladder of sizes, then swap HBAR into USDC on
// SaucerSwap V2 with a slippage floor. Also funds the buyer with the demo stablecoin.
// Usage: npx tsx scripts/hedera/swap.ts [hbarAmount]
import { readFileSync, writeFileSync } from "node:fs";
import { formatUnits } from "viem";
import { quote, quoteLadder, swapExactHbarIn } from "../../lib/hedera/saucerswap";
import { hexKey, need } from "../env";

const OUT = "deployments/hedera-testnet.json";
const SLIPPAGE_BPS = 100n; // 1%

async function main() {
  const hbar = BigInt(process.argv[2] ?? "20");
  const amountIn = hbar * 100_000_000n;
  const ladder = await quoteLadder("WHBAR", "USDC", [1n, 10n, 100n, 1000n].map((h) => h * 100_000_000n));
  for (const q of ladder) console.log(`quote ${formatUnits(q.amountIn, 8)} HBAR -> ${formatUnits(q.amountOut, 6)} USDC`);

  const expected = await quote("WHBAR", "USDC", amountIn);
  const minOut = (expected * (10_000n - SLIPPAGE_BPS)) / 10_000n;
  console.log(`swapping ${hbar} HBAR, expected ${formatUnits(expected, 6)} USDC, min ${formatUnits(minOut, 6)}`);

  const { hash, status } = await swapExactHbarIn({
    privateKey: hexKey("BUYER_KEY"), tokenOut: "USDC", amountInTinybar: amountIn, minOut,
    recipient: need("BUYER_WALLET") as `0x${string}`,
  });
  console.log(`swap ${status} https://hashscan.io/testnet/tx/${hash}`);
  if (status !== "success") process.exit(1);

  const state = JSON.parse(readFileSync(OUT, "utf8"));
  state.firstSwap = { hash, hbarIn: hbar.toString(), expectedUsdc: formatUnits(expected, 6), minUsdc: formatUnits(minOut, 6), at: new Date().toISOString() };
  writeFileSync(OUT, JSON.stringify(state, null, 2) + "\n");
}

main().catch((e) => { console.error(e); process.exit(1); });
