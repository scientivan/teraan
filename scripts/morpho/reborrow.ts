// Opens the demo loan again after a repayment, so the repay scene can be recorded again:
// the user's wallet borrows 5 USDC on Teraan's Morpho market and sends 4 to Teraan, leaving a
// shortfall that the repayment must cover with a Uniswap swap. Testnet only.
// Tops the wallet up with WETH from the LP wallet when it runs low (the swap spends it).
// Usage: npx tsx scripts/morpho/reborrow.ts
import { parseAbi, type Hex } from "viem";
import { hexKey } from "../env";
import { BORROWER, debtOf, MARKET, MORPHO, morphoAbi } from "../../lib/uniswap/morpho";
import { uniPublic, uniWallet, withLagRetry } from "../../lib/uniswap/unichain";
import dep from "../../deployments/unichain-morpho.json";

const erc = parseAbi(["function transfer(address,uint256) returns (bool)", "function balanceOf(address) view returns (uint256)"]);
(async () => {
  const c = uniPublic(), user = uniWallet(hexKey("BUYER_KEY"));
  if (user.account.address !== BORROWER) throw new Error("BUYER_KEY is not the borrower");
  const weth = await c.readContract({ address: MARKET.collateralToken, abi: erc, functionName: "balanceOf", args: [BORROWER] });
  if (weth < 300_000_000_000_000n) {
    const h = await uniWallet(hexKey("EVM_KEY")).writeContract({ address: MARKET.collateralToken, abi: erc, functionName: "transfer", args: [BORROWER, 500_000_000_000_000n] });
    console.log("weth top-up", (await c.waitForTransactionReceipt({ hash: h })).status, `https://sepolia.uniscan.xyz/tx/${h}`);
  }
  const before = await debtOf();
  if (before.borrowShares === 0n) {
    const h1 = await user.writeContract({ address: MORPHO, abi: morphoAbi, functionName: "borrow", args: [MARKET, 5_000_000n, 0n, BORROWER, BORROWER], gas: 400_000n });
    const r1 = await c.waitForTransactionReceipt({ hash: h1 });
    console.log("borrow", r1.status, `https://sepolia.uniscan.xyz/tx/${h1}`);
  }
  // Spend only while the wallet could still repay without a swap (a rerun after a failed spend).
  const usdc = await withLagRetry(async () => c.readContract({ address: MARKET.loanToken, abi: erc, functionName: "balanceOf", args: [BORROWER], blockNumber: await c.getBlockNumber() }));
  if (usdc < 4_500_000n) return console.log("loan open, wallet already short:", Number(usdc) / 1e6, "USDC");
  // Explicit gas: estimation on a lagging RPC node can miss the borrowed USDC and fail.
  const h2 = await user.writeContract({ address: MARKET.loanToken, abi: erc, functionName: "transfer", args: [(dep as { owner: string }).owner as Hex, 4_000_000n], gas: 100_000n });
  const r2 = await c.waitForTransactionReceipt({ hash: h2 });
  console.log("spend", r2.status, `https://sepolia.uniscan.xyz/tx/${h2}`);
  console.log("debt", Number((await debtOf(BORROWER, r2.blockNumber)).debtUsdc) / 1e6, "USDC");
})();
