// Second goal end to end: "Reset the LP range".
//   1. Read the LP position on Unichain Sepolia.
//   2. Buy lprange.teraan.eth over x402 (fee settles only if the proof checks pass).
//   3. Wallet re-checks the seller's recommendation with its own LP math and the mandate shocks.
//   4. With --approve, close the position and mint the recommended range. Log the verdict on HCS.
// It uses a separate small position (--mint-test creates one) so the main demo position is untouched.
// Usage: npx tsx scripts/uniswap/rerange.ts [--mint-test] [--approve] [baseUrl]
import { readFileSync, writeFileSync } from "node:fs";
import type { Hex } from "viem";
import "../env";
import { need, opt } from "../env";
import { readListing } from "../../lib/ens/read";
import { purchase } from "../../lib/buyer/purchase";
import { accountIdFor } from "../../lib/hedera/client";
import { logDecision } from "../../lib/hedera/hcs";
import { ENS_RESOLVER } from "../../lib/sellers/registry";
import { UNICHAIN_SEPOLIA as U } from "../../lib/networks";
import { FEE, ensureAllowance, npmAbi, poolState, readPosition, rerangePosition, uniPublic, uniWallet, usdcPerEthToTick } from "../../lib/uniswap/unichain";

const OUT = "deployments/unichain-sepolia.json";
const SHOCKS = [-20, -10, 10, 20];
const lpUsdc = (L: number, pa: number, pb: number, p: number) => (p <= pa ? 0 : L * (Math.sqrt(Math.min(p, pb)) - Math.sqrt(pa)));

async function mintTest(key: Hex) {
  const w = uniWallet(key), c = uniPublic(), st = await poolState();
  const usdc = 10_000_000n, weth = 400_000_000_000_000n; // 10 USDC + 0.0004 WETH
  const tickLower = Math.floor(usdcPerEthToTick(st.usdcPerEth * 1.03) / 60) * 60, tickUpper = Math.ceil(usdcPerEthToTick(st.usdcPerEth * 0.97) / 60) * 60;
  await ensureAllowance(key, U.usdc as Hex, U.positionManager as Hex, usdc);
  await ensureAllowance(key, U.weth as Hex, U.positionManager as Hex, weth);
  const h = await w.writeContract({ address: U.positionManager as Hex, abi: npmAbi, functionName: "mint", gas: 600_000n,
    args: [{ token0: U.usdc as Hex, token1: U.weth as Hex, fee: FEE, tickLower, tickUpper, amount0Desired: usdc, amount1Desired: weth, amount0Min: 0n, amount1Min: 0n, recipient: w.account.address, deadline: BigInt(Math.floor(Date.now() / 1000) + 600) }] });
  const r = await c.waitForTransactionReceipt({ hash: h });
  const t = r.logs.find((l) => l.address.toLowerCase() === U.positionManager.toLowerCase() && l.topics[0]?.startsWith("0xddf252ad"));
  return { tokenId: BigInt(t!.topics[3]!), tx: h };
}

async function main() {
  const args = process.argv.slice(2), base = args.find((a) => a.startsWith("http")) ?? opt("LOCAL_URL", "http://localhost:3000");
  const key = need("EVM_KEY") as Hex, saved = JSON.parse(readFileSync(OUT, "utf8"));
  saved.rerange ??= {};
  if (args.includes("--mint-test")) {
    const m = await mintTest(key);
    saved.rerange.testTokenId = m.tokenId.toString(); saved.rerange.mintTx = m.tx;
    writeFileSync(OUT, JSON.stringify(saved, null, 2) + "\n");
    console.log(`minted test position ${m.tokenId} tx ${m.tx}`);
    await new Promise((r) => setTimeout(r, 4000));
  }
  const tokenId = BigInt(saved.rerange.currentTokenId ?? saved.rerange.testTokenId);
  const pos = await readPosition(tokenId);
  const { L, pa, pb, p } = pos.lp;
  const depositUsd = pos.amounts.usdc + pos.amounts.eth * p;
  const worstNow = Math.max(...SHOCKS.map((s) => lpUsdc(L, pa, pb, p * (1 + s / 100))));
  console.log(`position ${tokenId}: range ${pa.toFixed(0)}..${pb.toFixed(0)} at ${p.toFixed(0)}, value ${depositUsd.toFixed(2)} USD, worst-case USDC ${worstNow.toFixed(2)}`);

  const listing = await readListing("lprange.teraan.eth", need("ENS_VERIFIER_WALLET") as Hex, ENS_RESOLVER);
  listing.endpoint = listing.endpoint.replace(/^https?:\/\/[^/]+/, base);
  const buyer = await accountIdFor(need("BUYER_WALLET"));
  const r = await purchase({ listing, input: { p, widthsPct: [3, 5, 10, 20], shocksPct: SHOCKS, depositUsd }, buyerAccountId: buyer, buyerKey: need("BUYER_KEY") });
  for (const c of r.checks) console.log(`${c.ok ? "PASS" : "FAIL"} ${c.id}`);
  const failed = r.checks.filter((c) => !c.ok).map((c) => c.id);
  const h1 = await logDecision({ kind: r.accepted ? "purchase_accepted" : "purchase_rejected", decisionId: `rerange-${tokenId}`, listing: listing.name, version: listing.version, reason: r.accepted ? "all checks passed" : `failed: ${failed.join(",")}`, digest: r.receipt?.responseSha256, txIds: r.settlementTx ? [r.settlementTx] : [] });
  console.log(`purchase accepted=${r.accepted} settlement=${r.settlementTx ?? "none"} hcs=${h1?.sequence}`);
  if (!r.accepted) return;

  // Wallet re-check: recompute the recommended range's worst-case USDC with our own math.
  const rec = (r.output!.result as { recommended: { widthPct: number; priceLower: number; priceUpper: number; worstUsdc: number } }).recommended;
  const sa = Math.sqrt(rec.priceLower), sb = Math.sqrt(rec.priceUpper), s0 = Math.sqrt(p);
  const L2 = depositUsd / ((s0 - sa) + (1 / s0 - 1 / sb) * p);
  const worstNew = Math.max(...SHOCKS.map((s) => lpUsdc(L2, rec.priceLower, rec.priceUpper, p * (1 + s / 100))));
  const inside = rec.priceLower < p && p < rec.priceUpper;
  const better = worstNew <= worstNow + 0.01;
  console.log(`seller recommends ${rec.widthPct}% range ${rec.priceLower}..${rec.priceUpper}; wallet worst-case USDC ${worstNew.toFixed(2)} vs now ${worstNow.toFixed(2)}; inside=${inside}`);
  if (!inside || !better) { console.log("wallet rejects the recommendation: keep the current range"); return; }
  if (!args.includes("--approve")) { console.log("plan ready; rerun with --approve to execute"); return; }

  const resume = args.find((a) => a.startsWith("--resume="))?.slice(9) as Hex | undefined;
  const x = await rerangePosition(key, tokenId, rec.priceLower, rec.priceUpper, 100, resume);
  console.log(`closed ${x.oldTokenId}, minted ${x.newTokenId} ticks ${x.tickLower}..${x.tickUpper}, used USDC ${x.used.usdc} WETH ${x.used.weth}`);
  for (const t of x.txs) console.log(`  https://sepolia.uniscan.xyz/tx/${t}`);
  const h2 = await logDecision({ kind: "decision", decisionId: `rerange-${tokenId}`, reason: `rerange ${rec.widthPct}%: worst-case USDC ${worstNow.toFixed(2)} to ${worstNew.toFixed(2)}`, digest: undefined, txIds: x.txs });
  saved.rerange.currentTokenId = x.newTokenId.toString();
  (saved.rerange.runs ??= []).push({ at: new Date().toISOString(), from: tokenId.toString(), to: x.newTokenId.toString(), widthPct: rec.widthPct, worstBefore: worstNow, worstAfter: worstNew, settlement: r.settlementTx, hcs: [h1?.sequence, h2?.sequence], txs: x.txs });
  writeFileSync(OUT, JSON.stringify(saved, null, 2) + "\n");
}
main().catch((e) => { console.error(String(e).slice(0, 500)); process.exit(1); });
