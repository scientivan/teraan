// Bonzo Finance (Aave v2 fork) on Hedera testnet, through the Hashio JSON-RPC relay.
// LendingPool 0xf67D...EbC2 was found in a third-party client and checked on chain before use:
// getReservesList() returns USDC (0.0.5449, the same token the wallet holds), WHBAR, SAUCE and
// others, and paused() is false. A deposit from the Teraan buyer account reverted with
// CALLER_NOT_AUTHORIZED (tx 0xb2c1f53a440fc679e770e2a984b3ef6c276b1a327899c286f2b4d6078834cbb3,
// 6 Dec 2026), so this account cannot open a loan here. The repayment goal therefore reads the
// real debt (0 for this account) and only calls repay when there is debt to repay.
import { createWalletClient, http, parseAbi, type Hex } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { hederaTestnet } from "viem/chains";
import { HEDERA_TESTNET } from "../networks";
import { hederaPublic } from "./saucerswap";

export const BONZO_POOL = "0xf67DBe9bD1B331cA379c44b5562EAa1CE831EbC2" as Hex;
export const USDC = HEDERA_TESTNET.tokens.USDC.evm as Hex;
const VARIABLE = 2n;

const poolAbi = parseAbi([
  "function deposit(address asset, uint256 amount, address onBehalfOf, uint16 referralCode)",
  "function borrow(address asset, uint256 amount, uint256 interestRateMode, uint16 referralCode, address onBehalfOf)",
  "function repay(address asset, uint256 amount, uint256 rateMode, address onBehalfOf) returns (uint256)",
  "function getUserAccountData(address user) view returns (uint256 totalCollateralETH, uint256 totalDebtETH, uint256 availableBorrowsETH, uint256 currentLiquidationThreshold, uint256 ltv, uint256 healthFactor)",
  "function getReserveData(address asset) view returns ((uint256 configuration, uint128 liquidityIndex, uint128 variableBorrowIndex, uint128 currentLiquidityRate, uint128 currentVariableBorrowRate, uint128 currentStableBorrowRate, uint40 lastUpdateTimestamp, address aTokenAddress, address stableDebtTokenAddress, address variableDebtTokenAddress, address interestRateStrategyAddress, uint8 id))",
]);
const erc20 = parseAbi([
  "function approve(address spender, uint256 amount) returns (bool)",
  "function allowance(address owner, address spender) view returns (uint256)",
  "function balanceOf(address) view returns (uint256)",
]);

const wallet = (key: Hex) => createWalletClient({ chain: hederaTestnet, transport: http(HEDERA_TESTNET.jsonRpc), account: privateKeyToAccount(key) });

async function send(key: Hex, args: Parameters<ReturnType<typeof wallet>["writeContract"]>[0]) {
  const hash = await wallet(key).writeContract({ gas: 1_500_000n, ...args } as never);
  const r = await hederaPublic.waitForTransactionReceipt({ hash });
  if (r.status !== "success") throw new Error(`Hedera tx reverted ${hash}`);
  return hash;
}

async function approve(key: Hex, amount: bigint) {
  const owner = privateKeyToAccount(key).address;
  const have = await hederaPublic.readContract({ address: USDC, abi: erc20, functionName: "allowance", args: [owner, BONZO_POOL] });
  if (have >= amount) return null;
  return send(key, { address: USDC, abi: erc20, functionName: "approve", args: [BONZO_POOL, amount * 10n] } as never);
}

export async function usdcDebt(user: Hex): Promise<number> {
  const r = await hederaPublic.readContract({ address: BONZO_POOL, abi: poolAbi, functionName: "getReserveData", args: [USDC] });
  const raw = await hederaPublic.readContract({ address: r.variableDebtTokenAddress, abi: erc20, functionName: "balanceOf", args: [user] });
  return Number(raw) / 1e6;
}
export async function usdcBalance(user: Hex): Promise<number> {
  return Number(await hederaPublic.readContract({ address: USDC, abi: erc20, functionName: "balanceOf", args: [user] })) / 1e6;
}
export async function accountData(user: Hex) {
  const d = await hederaPublic.readContract({ address: BONZO_POOL, abi: poolAbi, functionName: "getUserAccountData", args: [user] });
  return { collateral: d[0], debt: d[1], healthFactor: Number(d[5]) / 1e18 };
}

// Repays up to `amount` USDC of variable debt; Aave caps the pull at the actual debt.
export async function repayUsdc(key: Hex, amount: number) {
  const me = privateKeyToAccount(key).address;
  const raw = BigInt(Math.ceil(amount * 1e6));
  const txs: Hex[] = [];
  const a = await approve(key, raw); if (a) txs.push(a);
  txs.push(await send(key, { address: BONZO_POOL, abi: poolAbi, functionName: "repay", args: [USDC, raw, VARIABLE, me] } as never));
  return txs;
}
