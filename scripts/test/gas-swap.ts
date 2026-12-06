// Measures the real Hedera fee of one SaucerSwap USDC -> HBAR swap with the estimated gas limit.
// Usage: npx tsx scripts/test/gas-swap.ts [usdc=0.5]
import type { Hex } from "viem";
import { hexKey, need } from "../env";
import { quote, swapExactTokenForHbar, hederaTxIdFromHash } from "../../lib/hedera/saucerswap";
import { HEDERA_TESTNET } from "../../lib/networks";

async function main() {
  const usdc = Number(process.argv[2] ?? "0.5");
  const amountIn = BigInt(Math.round(usdc * 1e6));
  const out = await quote("USDC", "WHBAR", amountIn);
  const r = await swapExactTokenForHbar({ privateKey: hexKey("BUYER_KEY"), tokenIn: "USDC", amountIn, minOutTinybar: (out * 97n) / 100n, recipient: need("BUYER_WALLET") as Hex });
  console.log("status", r.status, "txs", r.hashes.length);
  for (const h of r.hashes) {
    let res: { gas_limit?: number; gas_used?: number } | null = null;
    for (let i = 0; i < 10 && !res?.gas_used; i++) { await new Promise((x) => setTimeout(x, 3000)); res = await (await fetch(`${HEDERA_TESTNET.mirrorNode}/contracts/results/${h}`)).json(); }
    const id = await hederaTxIdFromHash(h);
    const tx = id ? await (await fetch(`${HEDERA_TESTNET.mirrorNode}/transactions/${id.replace("@", "-").replace(/\.(\d+)$/, "-$1")}`)).json() : null;
    const fee = tx?.transactions?.[0]?.charged_tx_fee;
    console.log(h, "gas_limit", res?.gas_limit, "gas_used", res?.gas_used, "charged HBAR", fee ? fee / 1e8 : "?", id);
  }
}
main().catch((e) => { console.error(e); process.exit(1); });
