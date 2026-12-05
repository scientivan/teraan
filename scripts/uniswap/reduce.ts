// Runs the agent's Uniswap step by hand: remove a fraction of the LP, then swap USDC to WETH
// with a minimum output 1% below a fresh quote.
// Usage: npx tsx scripts/uniswap/reduce.ts <fraction> <swapUsdc>
import { readFileSync, writeFileSync } from "node:fs";
import type { Hex } from "viem";
import { hexKey } from "../env";
import { quoteUsdcToWeth, readPosition, reduceUsdcOnUniswap } from "../../lib/uniswap/unichain";

async function main() {
  const fraction = Number(process.argv[2] ?? "0.1"), swapUsdc = Number(process.argv[3] ?? "5");
  const p = "deployments/unichain-sepolia.json", saved = JSON.parse(readFileSync(p, "utf8"));
  const before = await readPosition(BigInt(saved.tokenId));
  const [q] = await quoteUsdcToWeth([swapUsdc]);
  const minOut = q.out * 0.99;
  console.log(`before: LP USDC ${before.amounts.usdc.toFixed(4)}; quote ${swapUsdc} USDC -> ${q.out.toFixed(8)} WETH, min ${minOut.toFixed(8)}`);
  const r = await reduceUsdcOnUniswap(hexKey("EVM_KEY") as Hex, BigInt(saved.tokenId), fraction, swapUsdc, minOut);
  for (const h of r.txs) console.log(`https://sepolia.uniscan.xyz/tx/${h}`);
  await new Promise((res) => setTimeout(res, 4000));
  const after = await readPosition(BigInt(saved.tokenId));
  console.log(`after: LP USDC ${after.amounts.usdc.toFixed(4)} (removed liquidity ${r.removedLiquidity})`);
  saved.reduceRuns = [...(saved.reduceRuns ?? []), { at: new Date().toISOString(), fraction, swapUsdc, minOut, txs: r.txs }];
  writeFileSync(p, JSON.stringify(saved, null, 2) + "\n");
}
main().catch((e) => { console.error(String(e).slice(0, 500)); process.exit(1); });
