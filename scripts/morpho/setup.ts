// One-time setup of a Morpho Blue lending market on Unichain Sepolia (testnet), so the
// "Prepare a loan repayment" goal repays a real loan. Idempotent: progress is saved to
// deployments/unichain-morpho.json and finished steps are skipped on a rerun.
//  1. Teraan deploys the official Morpho Blue (commit e9df9fb, built with forge from
//     github.com/morpho-org/morpho-blue), AdaptiveCurveIrm, and UniswapSpotOracle.
//  2. Teraan (owner) enables the IRM and the 86% LLTV, then creates the USDC/WETH market.
//  3. Teraan swaps a little ETH for USDC on Uniswap and supplies it as the lender.
//  4. The user's wallet (BUYER_KEY, its EVM address) gets gas and WETH, posts WETH collateral,
//     borrows 5 USDC, and spends 4 of it, so a repayment needs a Uniswap swap for the shortfall.
//     It also gets 0.0005 spare WETH to pay for that swap.
// Usage: MORPHO_OUT=<path to morpho-blue/out> npx tsx scripts/morpho/setup.ts
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseAbi, parseEther, type Hex } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { hexKey } from "../env";
import { FEE, poolAddress, routerAbi, SWAP_ROUTER02, uniPublic, uniWallet, ensureAllowance } from "../../lib/uniswap/unichain";
import { UNICHAIN_SEPOLIA as U } from "../../lib/networks";

const OUT = "deployments/unichain-morpho.json";
const st: Record<string, any> = JSON.parse(readFileSync(OUT, "utf8"));
const save = () => writeFileSync(OUT, JSON.stringify(st, null, 2) + "\n");
const tx = (h: Hex) => `https://sepolia.uniscan.xyz/tx/${h}`;
const art = (p: string) => JSON.parse(readFileSync(p, "utf8")) as { abi: any; bytecode: { object: Hex } };
const erc = parseAbi(["function transfer(address,uint256) returns (bool)", "function balanceOf(address) view returns (uint256)"]);
const LLTV = 860000000000000000n;

async function main() {
  const c = uniPublic();
  const ownerKey = hexKey("TERAAN_KEY"), userKey = hexKey("BUYER_KEY"), lpKey = hexKey("EVM_KEY");
  const owner = uniWallet(ownerKey), user = uniWallet(userKey), lp = uniWallet(lpKey);
  const wait = async (h: Hex, what: string) => { const r = await c.waitForTransactionReceipt({ hash: h }); if (r.status !== "success") throw new Error(`${what} reverted ${h}`); st.txs = { ...(st.txs ?? {}), [what]: h }; save(); console.log(what, tx(h)); return r; };
  const deploy = async (key: string, a: ReturnType<typeof art>, args: unknown[]) => {
    if (st[key]) return st[key] as Hex;
    const h = await owner.deployContract({ abi: a.abi, bytecode: a.bytecode.object, args } as never);
    const r = await wait(h, `deploy_${key}`);
    st[key] = r.contractAddress; save(); return st[key] as Hex;
  };
  const mo = process.env.MORPHO_OUT;
  if (!mo && !st.morpho) throw new Error("set MORPHO_OUT to morpho-blue/out");
  st.source = { repo: "https://github.com/morpho-org/morpho-blue", commit: "e9df9fb", oracle: "contracts/src/UniswapSpotOracle.sol" };
  st.owner = owner.account.address; st.borrower = user.account.address;

  const morpho = await deploy("morpho", st.morpho ? ({} as never) : art(join(mo!, "Morpho.sol/Morpho.json")), [owner.account.address]);
  const irm = await deploy("irm", st.irm ? ({} as never) : art(join(mo!, "AdaptiveCurveIrm.sol/AdaptiveCurveIrm.json")), [morpho]);
  const pool = await poolAddress();
  const oracle = await deploy("oracle", st.oracle ? ({} as never) : art("contracts/out/UniswapSpotOracle.sol/UniswapSpotOracle.json"), [pool, U.usdc]);
  st.market = { loanToken: U.usdc, collateralToken: U.weth, oracle, irm, lltv: LLTV.toString() }; save();
  const { morphoAbi, MARKET } = await import("../../lib/uniswap/morpho");
  const params = { ...MARKET, oracle: oracle as Hex, irm: irm as Hex, loanToken: U.usdc as Hex, collateralToken: U.weth as Hex, lltv: LLTV };

  if (!st.txs?.enable_irm) await wait(await owner.writeContract({ address: morpho, abi: morphoAbi, functionName: "enableIrm", args: [irm] }), "enable_irm");
  if (!st.txs?.enable_lltv) await wait(await owner.writeContract({ address: morpho, abi: morphoAbi, functionName: "enableLltv", args: [LLTV] }), "enable_lltv");
  if (!st.txs?.create_market) await wait(await owner.writeContract({ address: morpho, abi: morphoAbi, functionName: "createMarket", args: [params] }), "create_market");

  // Lender: swap 0.0004 ETH for USDC on our Uniswap pool, supply 9 USDC.
  if (!st.txs?.lender_swap) await wait(await owner.writeContract({ address: SWAP_ROUTER02, abi: routerAbi, functionName: "exactInputSingle", value: parseEther("0.0004"),
    args: [{ tokenIn: U.weth as Hex, tokenOut: U.usdc as Hex, fee: FEE, recipient: owner.account.address, amountIn: parseEther("0.0004"), amountOutMinimum: 9_000_000n, sqrtPriceLimitX96: 0n }], gas: 400_000n }), "lender_swap");
  if (!st.txs?.lender_supply) {
    await ensureAllowance(ownerKey, U.usdc as Hex, morpho, 9_000_000n);
    await wait(await owner.writeContract({ address: morpho, abi: morphoAbi, functionName: "supply", args: [params, 9_000_000n, 0n, owner.account.address, "0x"], gas: 300_000n }), "lender_supply");
  }
  // Borrower: gas from Teraan, WETH collateral from the LP wallet.
  if (!st.txs?.borrower_gas) await wait(await owner.sendTransaction({ to: user.account.address, value: parseEther("0.001") }), "borrower_gas");
  if (!st.txs?.borrower_weth) await wait(await lp.writeContract({ address: U.weth as Hex, abi: erc, functionName: "transfer", args: [user.account.address, parseEther("0.002")] }), "borrower_weth");
  if (!st.txs?.collateral) {
    await ensureAllowance(userKey, U.weth as Hex, morpho, parseEther("0.002"));
    await wait(await user.writeContract({ address: morpho, abi: morphoAbi, functionName: "supplyCollateral", args: [params, parseEther("0.002"), user.account.address, "0x"], gas: 300_000n }), "collateral");
  }
  if (!st.txs?.borrow) await wait(await user.writeContract({ address: morpho, abi: morphoAbi, functionName: "borrow", args: [params, 5_000_000n, 0n, user.account.address, user.account.address], gas: 400_000n }), "borrow");
  if (!st.txs?.spend) await wait(await user.writeContract({ address: U.usdc as Hex, abi: erc, functionName: "transfer", args: [owner.account.address, 4_000_000n] }), "spend");
  // Spare WETH in the user's wallet: the repayment swaps WETH for the USDC it is short.
  if (!st.txs?.borrower_weth_spare) await wait(await lp.writeContract({ address: U.weth as Hex, abi: erc, functionName: "transfer", args: [user.account.address, parseEther("0.0005")] }), "borrower_weth_spare");
  const { debtOf } = await import("../../lib/uniswap/morpho");
  const d = await debtOf(user.account.address);
  console.log("debt", Number(d.debtUsdc) / 1e6, "USDC, collateral", Number(d.collateralWeth) / 1e18, "WETH, borrower", user.account.address, privateKeyToAccount(userKey).address === user.account.address);
}
main().catch((e) => { console.error(e); process.exit(1); });
