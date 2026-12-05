// One-time Uniswap setup on Unichain Sepolia: wrap ETH, buy some USDC, and mint a WETH/USDC
// 0.3% position around the current price. Writes deployments/unichain-sepolia.json.
// Usage: npx tsx scripts/uniswap/setup.ts [wrapEth=0.025] [swapEth=0.006] [widthPct=10]
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { parseEther, type Hex } from "viem";
import { hexKey } from "../env";
import { UNICHAIN_SEPOLIA as U } from "../../lib/networks";
import { FEE, SWAP_ROUTER02, ensureAllowance, erc20, npmAbi, poolState, quoteUsdcToWeth, readPosition, routerAbi, uniPublic, uniWallet, usdcPerEthToTick } from "../../lib/uniswap/unichain";

const OUT = "deployments/unichain-sepolia.json";
const tx = (h: string) => `https://sepolia.uniscan.xyz/tx/${h}`;

async function main() {
  const [wrapEth = "0.025", swapEth = "0.006", widthPct = "10"] = process.argv.slice(2);
  const key = hexKey("EVM_KEY") as Hex;
  const w = uniWallet(key), c = uniPublic(), me = w.account.address;
  const saved = existsSync(OUT) ? JSON.parse(readFileSync(OUT, "utf8")) : {};
  if (saved.tokenId) { console.log("position exists", saved.tokenId); return; }

  const before = await poolState();
  console.log(`pool ${before.pool} tick ${before.tick} price ${before.usdcPerEth.toFixed(2)} USDC/WETH`);

  let h: Hex;
  let block: bigint | undefined;
  // Resumable: skip wrapping and buying USDC if a previous run already did it.
  const usdcNow = await c.readContract({ address: U.usdc as Hex, abi: erc20, functionName: "balanceOf", args: [me] });
  if (usdcNow === 0n) {
    h = await w.writeContract({ address: U.weth as Hex, abi: erc20, functionName: "deposit", value: parseEther(wrapEth) });
    await c.waitForTransactionReceipt({ hash: h }); saved.wrapTx = h; console.log("wrap", tx(h));
    await ensureAllowance(key, U.weth as Hex, SWAP_ROUTER02, parseEther(swapEth));
    h = await w.writeContract({ address: SWAP_ROUTER02, abi: routerAbi, functionName: "exactInputSingle",
      args: [{ tokenIn: U.weth as Hex, tokenOut: U.usdc as Hex, fee: FEE, recipient: me, amountIn: parseEther(swapEth), amountOutMinimum: 1n, sqrtPriceLimitX96: 0n }] });
    const r = await c.waitForTransactionReceipt({ hash: h }); saved.buyUsdcTx = h; block = r.blockNumber; console.log("swap WETH->USDC", tx(h));
  }
  // Read at the swap's block: the public RPC is load balanced and "latest" can lag behind.
  const [weth, usdc] = await Promise.all([
    c.readContract({ address: U.weth as Hex, abi: erc20, functionName: "balanceOf", args: [me], blockNumber: block }),
    c.readContract({ address: U.usdc as Hex, abi: erc20, functionName: "balanceOf", args: [me], blockNumber: block }),
  ]);
  const st = await poolState();
  const w_ = Number(widthPct) / 100;
  // token0 = USDC, so a higher USDC-per-WETH price is a LOWER tick.
  const tLow = Math.floor(usdcPerEthToTick(st.usdcPerEth * (1 + w_)) / 60) * 60;
  const tHigh = Math.ceil(usdcPerEthToTick(st.usdcPerEth * (1 - w_)) / 60) * 60;
  console.log(`balances WETH ${Number(weth) / 1e18} USDC ${Number(usdc) / 1e6}; range ticks ${tLow}..${tHigh}`);
  await ensureAllowance(key, U.weth as Hex, U.positionManager as Hex, weth);
  await ensureAllowance(key, U.usdc as Hex, U.positionManager as Hex, usdc);
  const params = { token0: U.usdc as Hex, token1: U.weth as Hex, fee: FEE, tickLower: tLow, tickUpper: tHigh,
    amount0Desired: usdc, amount1Desired: weth, amount0Min: 0n, amount1Min: 0n, recipient: me, deadline: BigInt(Math.floor(Date.now() / 1000) + 600) };
  // Retry: right after approve, a lagging RPC node can still see the old allowance (error STF).
  let sim;
  for (let i = 0; ; i++) {
    try { sim = await c.simulateContract({ account: w.account, address: U.positionManager as Hex, abi: npmAbi, functionName: "mint", args: [params] }); break; }
    catch (e) { if (i >= 5 || !String(e).includes("STF")) throw e; await new Promise((r) => setTimeout(r, 3000)); }
  }
  h = await w.writeContract(sim.request);
  const mintReceipt = await c.waitForTransactionReceipt({ hash: h });
  // Take the token ID from the ERC-721 Transfer log, not from the simulation.
  const transfer = mintReceipt.logs.find((l) => l.address.toLowerCase() === U.positionManager.toLowerCase() && l.topics[0]?.startsWith("0xddf252ad"));
  saved.tokenId = BigInt(transfer!.topics[3]!).toString(); saved.mintTx = h;
  writeFileSync(OUT, JSON.stringify(saved, null, 2) + "\n");
  await new Promise((r) => setTimeout(r, 4000));
  console.log(`mint tokenId ${saved.tokenId} used USDC ${Number(sim.result[2]) / 1e6} WETH ${Number(sim.result[3]) / 1e18}`, tx(h));

  const pos = await readPosition(BigInt(saved.tokenId));
  saved.position = { lp: pos.lp, amounts: pos.amounts, tickLower: pos.tickLower, tickUpper: pos.tickUpper };
  saved.quoteLadder = await quoteUsdcToWeth([1, 10, 50, 100]);
  writeFileSync(OUT, JSON.stringify(saved, null, 2) + "\n");
  console.log("position", JSON.stringify(saved.position), "\nladder", JSON.stringify(saved.quoteLadder));
}
main().catch((e) => { console.error(String(e).slice(0, 600)); process.exit(1); });
