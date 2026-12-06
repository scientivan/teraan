// SaucerSwap V2 on Hedera testnet through the Hashio JSON-RPC relay.
// Quotes come from QuoterV2; swaps go through SwapRouter.multicall(exactInput, refundETH).
import {
  concat, createPublicClient, createWalletClient, encodeFunctionData, http, numberToHex,
  parseAbi, type Hex,
} from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { hederaTestnet } from "viem/chains";
import { HEDERA_TESTNET } from "../networks";

const transport = http(HEDERA_TESTNET.jsonRpc);
export const hederaPublic = createPublicClient({ chain: hederaTestnet, transport });

const quoterAbi = parseAbi([
  "function quoteExactInput(bytes path, uint256 amountIn) returns (uint256 amountOut, uint160[] sqrtPriceX96AfterList, uint32[] initializedTicksCrossedList, uint256 gasEstimate)",
]);
const routerAbi = parseAbi([
  "function exactInput((bytes path, address recipient, uint256 deadline, uint256 amountIn, uint256 amountOutMinimum) params) payable returns (uint256 amountOut)",
  "function multicall(bytes[] data) payable returns (bytes[] results)",
  "function refundETH() payable",
  "function unwrapWHBAR(uint256 amountMinimum, address recipient) payable",
]);
const erc20Abi = parseAbi([
  "function approve(address spender, uint256 amount) returns (bool)",
  "function allowance(address owner, address spender) view returns (uint256)",
  "function balanceOf(address) view returns (uint256)",
]);

export type TokenSymbol = keyof typeof HEDERA_TESTNET.tokens;
export const FEE_030 = 3000;

export function path(tokenIn: TokenSymbol, tokenOut: TokenSymbol, fee = FEE_030): Hex {
  return concat([
    HEDERA_TESTNET.tokens[tokenIn].evm as Hex,
    numberToHex(fee, { size: 3 }),
    HEDERA_TESTNET.tokens[tokenOut].evm as Hex,
  ]);
}

export async function quote(tokenIn: TokenSymbol, tokenOut: TokenSymbol, amountIn: bigint): Promise<bigint> {
  const { result } = await hederaPublic.simulateContract({
    address: HEDERA_TESTNET.saucerswapV2.quoterV2.evm as Hex, abi: quoterAbi,
    functionName: "quoteExactInput", args: [path(tokenIn, tokenOut), amountIn],
  });
  return result[0];
}

// Quotes several sizes in one go. Used by the exit-plan service and by the agent snapshot.
export async function quoteLadder(tokenIn: TokenSymbol, tokenOut: TokenSymbol, sizes: bigint[]) {
  const out = await Promise.all(sizes.map((s) => quote(tokenIn, tokenOut, s).catch(() => 0n)));
  return sizes.map((amountIn, i) => ({ amountIn, amountOut: out[i] }));
}

// Hedera charges at least 80% of the gas LIMIT, not the gas used, so a fixed 1,000,000 limit cost
// about 1.67 HBAR per swap (measured 6 Dec 2026). The limit is now the relay's estimate plus 20%,
// clamped to [60k, fallback]. If the estimate fails, the old fixed limit is used.
export async function tightGas(from: Hex, to: Hex, data: Hex, value: bigint, fallback: bigint): Promise<bigint> {
  try {
    const g = await hederaPublic.estimateGas({ account: from, to, data, value });
    const lim = (g * 120n) / 100n;
    return lim < 60_000n ? 60_000n : lim > fallback ? fallback : lim;
  } catch { return fallback; }
}

// Swaps native HBAR into a token. amountInTinybar uses WHBAR's 8 decimals; the relay expects
// msg.value in 18-decimal weibars, so the value is scaled by 1e10.
export async function swapExactHbarIn(params: {
  privateKey: Hex; tokenOut: TokenSymbol; amountInTinybar: bigint; minOut: bigint; recipient: Hex;
}) {
  const account = privateKeyToAccount(params.privateKey);
  const wallet = createWalletClient({ chain: hederaTestnet, transport, account });
  const deadline = BigInt(Math.floor(Date.now() / 1000) + 300);
  const swap = encodeFunctionData({
    abi: routerAbi, functionName: "exactInput",
    args: [{ path: path("WHBAR", params.tokenOut), recipient: params.recipient, deadline, amountIn: params.amountInTinybar, amountOutMinimum: params.minOut }],
  });
  const refund = encodeFunctionData({ abi: routerAbi, functionName: "refundETH" });
  const router = HEDERA_TESTNET.saucerswapV2.swapRouter.evm as Hex;
  const value = params.amountInTinybar * 10_000_000_000n;
  const data = encodeFunctionData({ abi: routerAbi, functionName: "multicall", args: [[swap, refund]] });
  const gas = await tightGas(account.address, router, data, value, 1_000_000n);
  const hash = await wallet.sendTransaction({ to: router, data, value, gas });
  const receipt = await hederaPublic.waitForTransactionReceipt({ hash });
  return { hash, status: receipt.status };
}

// Swaps a token (e.g. USDC) into native HBAR: exactInput to the router, then unwrapWHBAR to the
// recipient, so the buyer does not need to associate WHBAR. minOutTinybar is in 8 decimals.
export async function swapExactTokenForHbar(params: {
  privateKey: Hex; tokenIn: TokenSymbol; amountIn: bigint; minOutTinybar: bigint; recipient: Hex;
}) {
  const account = privateKeyToAccount(params.privateKey);
  const wallet = createWalletClient({ chain: hederaTestnet, transport, account });
  const router = HEDERA_TESTNET.saucerswapV2.swapRouter.evm as Hex;
  const token = HEDERA_TESTNET.tokens[params.tokenIn].evm as Hex;
  const hashes: Hex[] = [];
  const allowance = await hederaPublic.readContract({ address: token, abi: erc20Abi, functionName: "allowance", args: [account.address, router] });
  if (allowance < params.amountIn) {
    const approveData = encodeFunctionData({ abi: erc20Abi, functionName: "approve", args: [router, 10n ** 15n] });
    const h = await wallet.sendTransaction({ to: token, data: approveData, gas: await tightGas(account.address, token, approveData, 0n, 1_000_000n) });
    await hederaPublic.waitForTransactionReceipt({ hash: h });
    hashes.push(h);
  }
  const deadline = BigInt(Math.floor(Date.now() / 1000) + 300);
  const swap = encodeFunctionData({
    abi: routerAbi, functionName: "exactInput",
    args: [{ path: path(params.tokenIn, "WHBAR"), recipient: router, deadline, amountIn: params.amountIn, amountOutMinimum: params.minOutTinybar }],
  });
  const unwrap = encodeFunctionData({ abi: routerAbi, functionName: "unwrapWHBAR", args: [params.minOutTinybar, params.recipient] });
  const data = encodeFunctionData({ abi: routerAbi, functionName: "multicall", args: [[swap, unwrap]] });
  const hash = await wallet.sendTransaction({ to: router, data, gas: await tightGas(account.address, router, data, 0n, 1_500_000n) });
  const receipt = await hederaPublic.waitForTransactionReceipt({ hash });
  hashes.push(hash);
  return { hash, hashes, status: receipt.status };
}

export async function tokenBalance(token: TokenSymbol, owner: Hex): Promise<bigint> {
  return hederaPublic.readContract({ address: HEDERA_TESTNET.tokens[token].evm as Hex, abi: erc20Abi, functionName: "balanceOf", args: [owner] });
}

export async function hederaTxIdFromHash(hash: Hex): Promise<string | null> {
  const res = await fetch(`${HEDERA_TESTNET.mirrorNode}/contracts/results/${hash}`);
  if (!res.ok) return null;
  const data = (await res.json()) as { hash?: string; timestamp?: string; from?: string };
  return data.timestamp ?? null;
}
