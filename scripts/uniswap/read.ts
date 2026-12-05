// Reads the demo LP position and a USDC->WETH quote ladder from Uniswap v3 on Unichain Sepolia.
import { readFileSync, writeFileSync } from "node:fs";
import "../env";
import { quoteUsdcToWeth, readPosition } from "../../lib/uniswap/unichain";

async function main() {
  const p = "deployments/unichain-sepolia.json", saved = JSON.parse(readFileSync(p, "utf8"));
  const pos = await readPosition(BigInt(saved.tokenId));
  console.log(`tokenId ${saved.tokenId} price ${pos.lp.p.toFixed(2)} USDC/WETH range ${pos.lp.pb.toFixed(0)}..${pos.lp.pa.toFixed(0)}`);
  console.log(`position holds USDC ${pos.amounts.usdc.toFixed(4)} WETH ${pos.amounts.eth.toFixed(6)} (L' ${pos.lp.L.toFixed(4)})`);
  const ladder = await quoteUsdcToWeth([1, 10, 50, 100]);
  for (const q of ladder) console.log(`quote ${q.in} USDC -> ${q.out.toFixed(8)} WETH (${(q.in / q.out).toFixed(2)} USDC/WETH)`);
  saved.position = { lp: pos.lp, amounts: pos.amounts, tickLower: pos.tickLower, tickUpper: pos.tickUpper };
  saved.quoteLadder = ladder;
  writeFileSync(p, JSON.stringify(saved, null, 2) + "\n");
}
main().catch((e) => { console.error(String(e).slice(0, 400)); process.exit(1); });
