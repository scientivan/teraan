// Morpho Blue lending market on Unichain Sepolia, used by the "Prepare a loan repayment" goal.
// Morpho has no Unichain Sepolia deployment, so Teraan deployed the official Morpho Blue code
// (github.com/morpho-org/morpho-blue, commit e9df9fb) itself: Morpho, AdaptiveCurveIrm, and a
// small oracle that reads the Uniswap v3 pool's spot price (contracts/src/UniswapSpotOracle.sol,
// testnet only). Market: borrow USDC against WETH at 86% LLTV. Addresses and setup txs are in
// deployments/unichain-morpho.json (scripts/morpho/setup.ts).
import { encodeAbiParameters, keccak256, parseAbi, type Hex } from "viem";
import depJson from "../../deployments/unichain-morpho.json";
import { ensureAllowance, erc20, uniPublic, uniWallet, withLagRetry } from "./unichain";

const dep = depJson as unknown as { morpho: string; borrower: string; market: { loanToken: string; collateralToken: string; oracle: string; irm: string; lltv: string } };
export type MarketParams = { loanToken: Hex; collateralToken: Hex; oracle: Hex; irm: Hex; lltv: bigint };
export const MORPHO = dep.morpho as Hex;
export const MARKET: MarketParams = !dep.market ? ({} as MarketParams) : { loanToken: dep.market.loanToken as Hex, collateralToken: dep.market.collateralToken as Hex, oracle: dep.market.oracle as Hex, irm: dep.market.irm as Hex, lltv: BigInt(dep.market.lltv) };
export const BORROWER = dep.borrower as Hex;

const P = "(address loanToken, address collateralToken, address oracle, address irm, uint256 lltv)";
export const morphoAbi = parseAbi([
  `function createMarket(${P} marketParams)`,
  "function enableIrm(address irm)",
  "function enableLltv(uint256 lltv)",
  `function supply(${P} marketParams, uint256 assets, uint256 shares, address onBehalf, bytes data) returns (uint256, uint256)`,
  `function supplyCollateral(${P} marketParams, uint256 assets, address onBehalf, bytes data)`,
  `function borrow(${P} marketParams, uint256 assets, uint256 shares, address onBehalf, address receiver) returns (uint256, uint256)`,
  `function repay(${P} marketParams, uint256 assets, uint256 shares, address onBehalf, bytes data) returns (uint256, uint256)`,
  `function accrueInterest(${P} marketParams)`,
  "function position(bytes32 id, address user) view returns (uint256 supplyShares, uint128 borrowShares, uint128 collateral)",
  "function market(bytes32 id) view returns (uint128 totalSupplyAssets, uint128 totalSupplyShares, uint128 totalBorrowAssets, uint128 totalBorrowShares, uint128 lastUpdate, uint128 fee)",
]);

export const marketId = (m: MarketParams = MARKET) =>
  keccak256(encodeAbiParameters([{ type: "address" }, { type: "address" }, { type: "address" }, { type: "address" }, { type: "uint256" }], [m.loanToken, m.collateralToken, m.oracle, m.irm, m.lltv]));

// Debt in USDC base units, rounded up like Morpho does (virtual shares 1e6, virtual assets 1).
// Reads stored totals, so interest since the last update is not included; repaying by shares
// clears the whole position regardless.
// blockNumber: read at a known block (the public RPC is load balanced and can lag one node).
export async function debtOf(user: Hex = BORROWER, blockNumber?: bigint) {
  const c = uniPublic(), id = marketId();
  const [pos, mk] = await withLagRetry(() => Promise.all([
    c.readContract({ address: MORPHO, abi: morphoAbi, functionName: "position", args: [id, user], blockNumber }),
    c.readContract({ address: MORPHO, abi: morphoAbi, functionName: "market", args: [id], blockNumber }),
  ]));
  const shares = pos[1], tA = mk[2], tS = mk[3];
  const assets = shares === 0n ? 0n : (shares * (tA + 1n) + (tS + 1_000_000n) - 1n) / (tS + 1_000_000n);
  return { borrowShares: shares, debtUsdc: assets, collateralWeth: pos[2] };
}

// Repays the whole position by shares (no dust left), after approving USDC to Morpho.
// minBlock: a block the read must not be older than (for example the receipt of the swap that
// brought the USDC in).
export async function repayAll(key: Hex, user: Hex = BORROWER, minBlock = 0n) {
  const w = uniWallet(key), c = uniPublic(), txs: Hex[] = [];
  // Read debt and wallet USDC at one block, so a lagging RPC node cannot mix old and new state.
  let bn = await c.getBlockNumber();
  if (bn < minBlock) bn = minBlock;
  const { borrowShares, debtUsdc } = await debtOf(user, bn);
  if (borrowShares === 0n) return { txs, repaidUsdc: 0n, block: undefined };
  const have = await withLagRetry(() => c.readContract({ address: MARKET.loanToken, abi: erc20, functionName: "balanceOf", args: [w.account.address], blockNumber: bn }));
  if (have < debtUsdc + 1n) throw new Error(`wallet holds ${Number(have) / 1e6} USDC, debt is ${Number(debtUsdc) / 1e6}; nothing sent`);
  const a = await ensureAllowance(key, MARKET.loanToken, MORPHO, debtUsdc + debtUsdc / 100n + 10n);
  if (a) txs.push(a);
  const h = await w.writeContract({ address: MORPHO, abi: morphoAbi, functionName: "repay", args: [MARKET, 0n, borrowShares, user, "0x"], gas: 300_000n });
  const r = await c.waitForTransactionReceipt({ hash: h });
  if (r.status !== "success") throw new Error(`morpho repay reverted ${h}`);
  txs.push(h);
  return { txs, repaidUsdc: debtUsdc, block: r.blockNumber };
}
