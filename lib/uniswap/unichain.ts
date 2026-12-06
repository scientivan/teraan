// Uniswap v3 on Unichain Sepolia: read an LP position, quote at several sizes, and execute the
// agent's Uniswap step (remove liquidity, then swap USDC to WETH with a minimum output).
// Pool WETH/USDC 0.3%: token0 = USDC (6 decimals), token1 = WETH (18 decimals).
import { createPublicClient, createWalletClient, http, maxUint128, parseAbi, type Hex } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { unichainSepolia } from "viem/chains";
import { UNICHAIN_SEPOLIA as U } from "../networks";

export const SWAP_ROUTER02 = "0xd1AAE39293221B77B0C71fBD6dCb7Ea29Bb5B166" as const; // verified: factory() and WETH9() match
export const FEE = 3000;
const rpc = () => process.env.UNICHAIN_SEPOLIA_RPC_URL || "https://sepolia.unichain.org";

export const uniPublic = () => createPublicClient({ chain: unichainSepolia, transport: http(rpc()) });
export const uniWallet = (key: Hex) => createWalletClient({ account: privateKeyToAccount(key), chain: unichainSepolia, transport: http(rpc()) });

export const erc20 = parseAbi([
  "function balanceOf(address) view returns (uint256)",
  "function approve(address,uint256) returns (bool)",
  "function allowance(address,address) view returns (uint256)",
  "function deposit() payable",
]);
const factoryAbi = parseAbi(["function getPool(address,address,uint24) view returns (address)"]);
const poolAbi = parseAbi([
  "function slot0() view returns (uint160 sqrtPriceX96, int24 tick, uint16, uint16, uint16, uint8, bool)",
  "function liquidity() view returns (uint128)",
]);
export const npmAbi = parseAbi([
  "function positions(uint256) view returns (uint96 nonce, address operator, address token0, address token1, uint24 fee, int24 tickLower, int24 tickUpper, uint128 liquidity, uint256, uint256, uint128 tokensOwed0, uint128 tokensOwed1)",
  "function mint((address token0, address token1, uint24 fee, int24 tickLower, int24 tickUpper, uint256 amount0Desired, uint256 amount1Desired, uint256 amount0Min, uint256 amount1Min, address recipient, uint256 deadline)) payable returns (uint256 tokenId, uint128 liquidity, uint256 amount0, uint256 amount1)",
  "function decreaseLiquidity((uint256 tokenId, uint128 liquidity, uint256 amount0Min, uint256 amount1Min, uint256 deadline)) payable returns (uint256 amount0, uint256 amount1)",
  "function collect((uint256 tokenId, address recipient, uint128 amount0Max, uint128 amount1Max)) payable returns (uint256 amount0, uint256 amount1)",
  "function multicall(bytes[]) payable returns (bytes[])",
]);
const quoterAbi = parseAbi([
  "function quoteExactInputSingle((address tokenIn, address tokenOut, uint256 amountIn, uint24 fee, uint160 sqrtPriceLimitX96)) returns (uint256 amountOut, uint160 sqrtPriceX96After, uint32 initializedTicksCrossed, uint256 gasEstimate)",
]);
export const routerAbi = parseAbi([
  "function exactInputSingle((address tokenIn, address tokenOut, uint24 fee, address recipient, uint256 amountIn, uint256 amountOutMinimum, uint160 sqrtPriceLimitX96)) payable returns (uint256 amountOut)",
]);

// The public Unichain Sepolia RPC is load balanced. Right after a transaction, gas estimation can
// hit a node that has not seen it yet, so a fresh approve or collect looks missing (error STF).
export async function withLagRetry<T>(fn: () => Promise<T>, tries = 6): Promise<T> {
  for (let i = 0; ; i++) {
    try { return await fn(); }
    catch (e) { if (i >= tries - 1 || !/STF|Invalid token ID|nonce too low|block not found/.test(String(e))) throw e; await new Promise((r) => setTimeout(r, 3000)); }
  }
}

export async function poolAddress(): Promise<Hex> {
  return uniPublic().readContract({ address: U.v3Factory as Hex, abi: factoryAbi, functionName: "getPool", args: [U.usdc as Hex, U.weth as Hex, FEE] });
}

// Human price: USDC per WETH, from the raw token1/token0 ratio.
export const tickToUsdcPerEth = (tick: number) => 1 / (Math.pow(1.0001, tick) * 1e-12);
export const usdcPerEthToTick = (p: number) => Math.log(1 / (p * 1e-12)) / Math.log(1.0001);

export async function poolState() {
  const c = uniPublic(), pool = await poolAddress();
  const [slot0, liquidity] = await Promise.all([
    c.readContract({ address: pool, abi: poolAbi, functionName: "slot0" }),
    c.readContract({ address: pool, abi: poolAbi, functionName: "liquidity" }),
  ]);
  const sqrtP = Number(slot0[0]) / 2 ** 96;
  return { pool, tick: slot0[1], sqrtPriceX96: slot0[0], liquidity, usdcPerEth: 1 / (sqrtP * sqrtP * 1e-12) };
}

// Position in the units the seller methods use: L' = L_raw * 1e-12, prices in USDC per WETH.
// With token0 = USDC, the upper tick is the LOWER USDC-per-WETH price.
export async function readPosition(tokenId: bigint) {
  const c = uniPublic();
  const p = await withLagRetry(() => c.readContract({ address: U.positionManager as Hex, abi: npmAbi, functionName: "positions", args: [tokenId] }));
  const state = await poolState();
  const L = Number(p[7]) * 1e-12;
  const pa = tickToUsdcPerEth(p[6]), pb = tickToUsdcPerEth(p[5]);
  const price = state.usdcPerEth;
  const s = Math.sqrt(price), sa = Math.sqrt(pa), sb = Math.sqrt(pb);
  const amounts = price <= pa ? { eth: L * (1 / sa - 1 / sb), usdc: 0 }
    : price >= pb ? { eth: 0, usdc: L * (sb - sa) }
    : { eth: L * (1 / s - 1 / sb), usdc: L * (s - sa) };
  return { tokenId, liquidityRaw: p[7], tickLower: p[5], tickUpper: p[6], lp: { L, pa, pb, p: price }, amounts, pool: state };
}

export async function quoteUsdcToWeth(amountsUsdc: number[]) {
  const c = uniPublic();
  const out: { in: number; out: number }[] = [];
  for (const a of amountsUsdc) {
    const { result } = await c.simulateContract({
      address: U.quoterV2 as Hex, abi: quoterAbi, functionName: "quoteExactInputSingle",
      args: [{ tokenIn: U.usdc as Hex, tokenOut: U.weth as Hex, amountIn: BigInt(Math.round(a * 1e6)), fee: FEE, sqrtPriceLimitX96: 0n }],
    });
    out.push({ in: a, out: Number(result[0]) / 1e18 });
  }
  return out;
}

async function ensureAllowance(key: Hex, token: Hex, spender: Hex, amount: bigint) {
  const w = uniWallet(key), c = uniPublic();
  const cur = await c.readContract({ address: token, abi: erc20, functionName: "allowance", args: [w.account.address, spender] });
  if (cur >= amount) return null;
  const hash = await w.writeContract({ address: token, abi: erc20, functionName: "approve", args: [spender, 2n ** 255n] });
  await c.waitForTransactionReceipt({ hash });
  return hash;
}

// Agent step on Uniswap: remove `fraction` of the position's liquidity, collect, then swap
// `swapUsdc` of USDC to WETH with a floor of `minWethOut`. Returns every tx hash.
export async function reduceUsdcOnUniswap(key: Hex, tokenId: bigint, fraction: number, swapUsdc: number, minWethOut: number) {
  const w = uniWallet(key), c = uniPublic(), me = w.account.address;
  const pos = await c.readContract({ address: U.positionManager as Hex, abi: npmAbi, functionName: "positions", args: [tokenId] });
  const liq = BigInt(Math.floor(Number(pos[7]) * Math.min(1, Math.max(0, fraction))));
  const deadline = BigInt(Math.floor(Date.now() / 1000) + 600);
  const txs: Hex[] = [];
  if (liq > 0n) {
    const { encodeFunctionData } = await import("viem");
    const calls = [
      encodeFunctionData({ abi: npmAbi, functionName: "decreaseLiquidity", args: [{ tokenId, liquidity: liq, amount0Min: 0n, amount1Min: 0n, deadline }] }),
      encodeFunctionData({ abi: npmAbi, functionName: "collect", args: [{ tokenId, recipient: me, amount0Max: maxUint128, amount1Max: maxUint128 }] }),
    ];
    // Explicit gas: estimates from a lagging RPC node can be far too low (seen: OutOfGas on swap).
    const h = await w.writeContract({ address: U.positionManager as Hex, abi: npmAbi, functionName: "multicall", args: [calls], gas: 500_000n });
    await c.waitForTransactionReceipt({ hash: h });
    txs.push(h);
  }
  const amountIn = BigInt(Math.round(swapUsdc * 1e6));
  if (amountIn > 0n) {
    const a = await ensureAllowance(key, U.usdc as Hex, SWAP_ROUTER02, amountIn);
    if (a) txs.push(a);
    const h = await withLagRetry(() => w.writeContract({
      address: SWAP_ROUTER02, abi: routerAbi, functionName: "exactInputSingle",
      args: [{ tokenIn: U.usdc as Hex, tokenOut: U.weth as Hex, fee: FEE, recipient: me, amountIn, amountOutMinimum: BigInt(Math.floor(minWethOut * 1e18)), sqrtPriceLimitX96: 0n }],
      gas: 400_000n,
    }));
    const r = await c.waitForTransactionReceipt({ hash: h });
    if (r.status !== "success") throw new Error(`uniswap swap reverted ${h}`);
    txs.push(h);
  }
  return { removedLiquidity: liq, txs };
}

export { ensureAllowance };

// LP range reset: close `tokenId` fully (decrease all liquidity + collect in one multicall), then
// mint a new position over [priceLower, priceUpper] USDC per WETH with what came out. Ticks snap to
// the 0.3% pool's spacing of 60. Returns the new token ID (read from the Transfer log) and tx hashes.
const collectEvent = parseAbi(["event Collect(uint256 indexed tokenId, address recipient, uint256 amount0, uint256 amount1)"]);

// Amounts collected, read from the Collect event in the close receipt (not from balances, which a
// lagging RPC node may not have caught up on; seen: "Requested resource not found").
export async function collectedIn(closeTx: Hex, tokenId: bigint) {
  const { parseEventLogs } = await import("viem");
  const r = await uniPublic().waitForTransactionReceipt({ hash: closeTx });
  const ev = parseEventLogs({ abi: collectEvent, logs: r.logs }).find((e) => e.args.tokenId === tokenId);
  if (!ev) throw new Error(`no Collect event for ${tokenId} in ${closeTx}`);
  return { usdc: ev.args.amount0, weth: ev.args.amount1 };
}

export async function rerangePosition(key: Hex, tokenId: bigint, priceLower: number, priceUpper: number, slippageBps = 100, resumeCloseTx?: Hex) {
  const w = uniWallet(key), c = uniPublic(), me = w.account.address;
  const { encodeFunctionData } = await import("viem");
  const deadline = BigInt(Math.floor(Date.now() / 1000) + 600);
  const txs: Hex[] = [];
  let close = resumeCloseTx;
  if (!close) {
  const pos = await withLagRetry(() => c.readContract({ address: U.positionManager as Hex, abi: npmAbi, functionName: "positions", args: [tokenId] }));
  const calls = [
    ...(pos[7] > 0n ? [encodeFunctionData({ abi: npmAbi, functionName: "decreaseLiquidity", args: [{ tokenId, liquidity: pos[7], amount0Min: 0n, amount1Min: 0n, deadline }] })] : []),
    encodeFunctionData({ abi: npmAbi, functionName: "collect", args: [{ tokenId, recipient: me, amount0Max: maxUint128, amount1Max: maxUint128 }] }),
  ];
  close = await w.writeContract({ address: U.positionManager as Hex, abi: npmAbi, functionName: "multicall", args: [calls], gas: 500_000n });
  const closeR = await c.waitForTransactionReceipt({ hash: close });
  if (closeR.status !== "success") throw new Error(`close reverted ${close}`);
  }
  txs.push(close);
  const { usdc, weth } = await collectedIn(close, tokenId);
  void me;
  // token0 = USDC: a higher USDC-per-WETH price is a LOWER tick.
  const tickLower = Math.floor(usdcPerEthToTick(priceUpper) / 60) * 60;
  const tickUpper = Math.ceil(usdcPerEthToTick(priceLower) / 60) * 60;
  for (const [t, amt] of [[U.usdc, usdc], [U.weth, weth]] as const) {
    const a = await ensureAllowance(key, t as Hex, U.positionManager as Hex, amt);
    if (a) txs.push(a);
  }
  const keep = BigInt(10_000 - slippageBps);
  const params = { token0: U.usdc as Hex, token1: U.weth as Hex, fee: FEE, tickLower, tickUpper,
    amount0Desired: usdc, amount1Desired: weth, amount0Min: 0n, amount1Min: 0n, recipient: me, deadline };
  const sim = await withLagRetry(() => c.simulateContract({ account: w.account, address: U.positionManager as Hex, abi: npmAbi, functionName: "mint", args: [params] }));
  // Minimums from the simulation: the real mint must use at least (1 - slippage) of what was simulated.
  const [, , a0, a1] = sim.result;
  const mint = await withLagRetry(() => w.writeContract({ address: U.positionManager as Hex, abi: npmAbi, functionName: "mint", args: [{ ...params, amount0Min: (a0 * keep) / 10_000n, amount1Min: (a1 * keep) / 10_000n }], gas: 600_000n }));
  const mintR = await c.waitForTransactionReceipt({ hash: mint });
  if (mintR.status !== "success") throw new Error(`mint reverted ${mint}`);
  txs.push(mint);
  const transfer = mintR.logs.find((l) => l.address.toLowerCase() === U.positionManager.toLowerCase() && l.topics[0]?.startsWith("0xddf252ad"));
  const newTokenId = BigInt(transfer!.topics[3]!);
  return { oldTokenId: tokenId, newTokenId, tickLower, tickUpper, collected: { usdc: Number(usdc) / 1e6, weth: Number(weth) / 1e18 }, used: { usdc: Number(a0) / 1e6, weth: Number(a1) / 1e18 }, txs };
}

// WETH -> USDC (used to cover a loan repayment shortfall). quote returns USDC base units.
export async function quoteWethToUsdc(amountInWei: bigint): Promise<bigint> {
  const { result } = await uniPublic().simulateContract({
    address: U.quoterV2 as Hex, abi: quoterAbi, functionName: "quoteExactInputSingle",
    args: [{ tokenIn: U.weth as Hex, tokenOut: U.usdc as Hex, amountIn: amountInWei, fee: FEE, sqrtPriceLimitX96: 0n }],
  });
  return result[0];
}
export async function swapWethForUsdc(key: Hex, amountInWei: bigint, minOutUsdc: bigint) {
  const w = uniWallet(key), c = uniPublic(), me = w.account.address;
  const txs: Hex[] = [];
  const a = await ensureAllowance(key, U.weth as Hex, SWAP_ROUTER02, amountInWei);
  if (a) txs.push(a);
  const h = await withLagRetry(() => w.writeContract({
    address: SWAP_ROUTER02, abi: routerAbi, functionName: "exactInputSingle",
    args: [{ tokenIn: U.weth as Hex, tokenOut: U.usdc as Hex, fee: FEE, recipient: me, amountIn: amountInWei, amountOutMinimum: minOutUsdc, sqrtPriceLimitX96: 0n }],
    gas: 400_000n,
  }));
  const r = await c.waitForTransactionReceipt({ hash: h });
  if (r.status !== "success") throw new Error(`uniswap swap reverted ${h}`);
  txs.push(h);
  return { txs, block: r.blockNumber };
}
