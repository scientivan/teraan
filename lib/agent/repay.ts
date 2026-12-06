// Third goal: "Prepare a loan repayment", on a real Morpho Blue loan on Unichain Sepolia.
//   plan:    read the user's USDC debt and wallet balance from Morpho and the chain, get a fresh
//            Uniswap quote, buy repay.teraan.eth over x402 (Hedera), then recheck the seller's
//            swap size against the wallet's own quote and balances.
//   execute: swap WETH for the USDC the wallet is short on Uniswap (with the seller's minimum
//            output), repay the whole position on Morpho by shares, then read the debt again.
// The Morpho market is Teraan's own deployment of the official Morpho Blue code (see
// lib/uniswap/morpho.ts). Bonzo on Hedera testnet refused deposits, so it is not used.
import { randomUUID } from "node:crypto";
import { formatUnits, parseAbi, type Hex } from "viem";
import { readListing } from "../ens/read";
import { purchase } from "../buyer/purchase";
import { accountIdFor } from "../hedera/client";
import { logDecision } from "../hedera/hcs";
import { quoteWethToUsdc, swapWethForUsdc, uniPublic, withLagRetry } from "../uniswap/unichain";
import { debtOf, MORPHO, repayAll } from "../uniswap/morpho";
import { UNICHAIN_SEPOLIA as U } from "../networks";
import { ENS_RESOLVER } from "../sellers/registry";
import type { AgentEvent, Purchase } from "./types";

const erc = parseAbi(["function balanceOf(address) view returns (uint256)"]);
const bal = (token: string, who: Hex, blockNumber: bigint) => withLagRetry(() => uniPublic().readContract({ address: token as Hex, abi: erc, functionName: "balanceOf", args: [who], blockNumber }));
const uniscan = (h: string) => `https://sepolia.uniscan.xyz/tx/${h}`;

const MAX_AGE_SEC = 600;
const env = (n: string) => { const v = process.env[n]; if (!v) throw new Error(`Missing ${n}`); return v; };

export type RepayPlan = {
  id: string; createdAt: string; debtUsdc: number; debtSource: "morpho"; borrower?: string; walletUsdc: number; walletWeth: number;
  wethPerUsdc: number; purchase?: Purchase;
  answer?: { repayAmount: number; shortfall: number; swap: { amountInMax: number; minOut: number } | null };
  walletOutUsdc?: number; verdict: "approve" | "keep" | "no_answer"; reason: string;
};

// borrower: whose Morpho loan to repay (a connected wallet). Default: the demo wallet. Answers are
// always paid from the agent's own Hedera account (BUYER_KEY), never from the borrower.
export async function planRepay(opts: { baseUrl?: string; emit?: (e: AgentEvent) => void; borrower?: Hex; payer?: { accountId: string; key: string; label: string }; maxPriceHbar?: number }): Promise<RepayPlan> {
  const emit = (phase: string, message: string, data?: unknown) => opts.emit?.({ at: new Date().toISOString(), phase, message, data });
  const id = `repay-${Date.now().toString(36)}-${randomUUID().slice(0, 4)}`;
  const me = opts.borrower ?? (env("BUYER_WALLET") as Hex);
  // Every read is pinned to one block: the public RPC is load balanced and a lagging node could
  // otherwise return a debt from one block and a balance from an older one.
  const bn = await uniPublic().getBlockNumber();
  const [d, usdcRaw, wethRaw, per001] = await Promise.all([debtOf(me, bn), bal(U.usdc, me, bn), bal(U.weth, me, bn), quoteWethToUsdc(10n ** 15n)]);
  const debtUsdc = Number(d.debtUsdc) / 1e6, walletUsdc = Number(usdcRaw) / 1e6, walletWeth = Number(wethRaw) / 1e18;
  const usdcPerWeth = Number(per001) / 1e6 / 0.001, wethPerUsdc = 1 / usdcPerWeth;
  emit("snapshot", `Morpho (${MORPHO.slice(0, 10)}…) shows ${debtUsdc.toFixed(4)} USDC borrowed against ${(Number(d.collateralWeth) / 1e18).toFixed(4)} WETH. Wallet holds ${walletUsdc.toFixed(4)} USDC and ${walletWeth.toFixed(5)} WETH.`);
  emit("snapshot", `Uniswap quote: 1 WETH sells for about ${usdcPerWeth.toFixed(0)} USDC`);
  const base = { id, createdAt: new Date().toISOString(), debtUsdc, debtSource: "morpho" as const, borrower: me, walletUsdc, walletWeth, wethPerUsdc };
  if (debtUsdc <= 0) return { ...base, verdict: "keep", reason: "no Morpho debt on this wallet, nothing to repay" };

  let listing = await readListing("repay.teraan.eth", env("ENS_VERIFIER_WALLET") as Hex, ENS_RESOLVER);
  if (opts.baseUrl) listing = { ...listing, endpoint: listing.endpoint.replace(/^https?:\/\/[^/]+/, opts.baseUrl) };
  // The mandate's per-answer limit applies here too: a listing priced above it is not bought.
  if (opts.maxPriceHbar !== undefined && Number(listing.price.replace(/\s*HBAR/i, "")) > opts.maxPriceHbar) throw new Error(`${listing.name} costs ${listing.price}, above the mandate limit of ${opts.maxPriceHbar} HBAR per answer`);
  const payer = opts.payer ?? { accountId: await accountIdFor(env("BUYER_WALLET")), key: env("BUYER_KEY"), label: "Teraan's testnet buyer account" };
  emit("budget", `Answers are paid from ${payer.label} (${payer.accountId})`);
  emit("market", `Asking ${listing.name} v${listing.version} (${listing.price}) to size the repayment`);
  const r = await purchase({
    listing, buyerAccountId: payer.accountId, buyerKey: payer.key,
    input: { debtAsset: "USDC", debtAmount: debtUsdc, walletBalance: walletUsdc, payWith: "WETH", pricePerUnit: wethPerUsdc, maxSlippageBps: 100, bufferBps: 20, venue: "uniswap_v3" },
  });
  const failed = r.checks.filter((c) => !c.ok).map((c) => c.id);
  const h = await logDecision({ kind: r.accepted ? "purchase_accepted" : "purchase_rejected", decisionId: id, listing: listing.name, version: listing.version, reason: r.accepted ? "all checks passed" : `failed: ${failed.join(",")}`, digest: r.receipt?.responseSha256, txIds: r.settlementTx ? [r.settlementTx] : [] }).catch(() => null);
  const p: Purchase = { listing: listing.name, service: listing.service, priceHbar: Number(listing.price.replace(/\s*HBAR/i, "")), accepted: r.accepted, refusedBy: r.refusedBy, checks: r.checks, settlementTx: r.settlementTx, result: r.output?.result, explanation: r.output?.explanation, hcsSeq: h?.sequence, status: r.status, paymentTxId: r.paymentTxId };
  emit("purchase", r.accepted ? `${listing.name} accepted, fee settled` : `${listing.name} refused (${failed.join(", ")}), no fee paid`, p);
  if (!r.accepted) return { ...base, purchase: p, verdict: "no_answer", reason: "no verified answer, nothing is prepared" };

  // Wallet re-check: wallet USDC plus the swap minimum must cover the debt, the wallet must hold
  // the WETH, and the seller's WETH amount must buy at least minOut at today's Uniswap quote.
  const ans = r.output!.result as RepayPlan["answer"];
  if (!ans) return { ...base, purchase: p, verdict: "keep", reason: "the answer had no plan" };
  if (!ans.swap) {
    const ok = walletUsdc >= debtUsdc;
    return { ...base, purchase: p, answer: ans, verdict: ok ? "approve" : "keep", reason: ok ? "the wallet already holds enough USDC, repay without a swap" : "the seller found no shortfall but the wallet holds less than the debt" };
  }
  const out = Number(await quoteWethToUsdc(BigInt(Math.floor(ans.swap.amountInMax * 1e18)))) / 1e6;
  const covers = walletUsdc + ans.swap.minOut >= debtUsdc - 1e-6;
  const hasWeth = walletWeth >= ans.swap.amountInMax;
  const ok = covers && hasWeth && out >= ans.swap.minOut;
  const reason = !covers ? `wallet ${walletUsdc.toFixed(4)} + swap minimum ${ans.swap.minOut} USDC does not cover the debt ${debtUsdc.toFixed(4)}`
    : !hasWeth ? `the swap needs ${ans.swap.amountInMax} WETH, the wallet holds ${walletWeth.toFixed(6)}`
    : out < ans.swap.minOut ? `${ans.swap.amountInMax} WETH buys only ${out.toFixed(4)} USDC now, below the minimum ${ans.swap.minOut}`
    : `${ans.swap.amountInMax} WETH buys ${out.toFixed(4)} USDC now; with the wallet's ${walletUsdc.toFixed(4)} USDC that covers the ${debtUsdc.toFixed(4)} USDC debt`;
  emit("plan", `Wallet check: ${reason}`);
  return { ...base, purchase: p, answer: ans, walletOutUsdc: out, verdict: ok ? "approve" : "keep", reason };
}

export async function executeRepay(plan: RepayPlan, emitFn?: (e: AgentEvent) => void) {
  const emit = (phase: string, message: string, data?: unknown) => emitFn?.({ at: new Date().toISOString(), phase, message, data });
  if (plan.verdict !== "approve" || !plan.answer) throw new Error("the wallet did not approve this plan");
  const age = (Date.now() - Date.parse(plan.createdAt)) / 1000;
  if (age > MAX_AGE_SEC) throw new Error(`plan is ${age.toFixed(0)} s old, max ${MAX_AGE_SEC} s; plan again`);
  const me = env("BUYER_WALLET") as Hex, key = ("0x" + env("BUYER_KEY").replace(/^0x/, "")) as Hex;
  const steps: { step: string; status: string; detail: string; url: string }[] = [];
  const txIds: string[] = [];
  let swapBlock = 0n;
  if (plan.answer.swap) {
    const { amountInMax, minOut } = plan.answer.swap;
    emit("execute", `Uniswap: swap ${amountInMax} WETH into at least ${minOut} USDC`);
    const { txs, block } = await swapWethForUsdc(key, BigInt(Math.floor(amountInMax * 1e18)), BigInt(Math.floor(minOut * 1e6)));
    swapBlock = block;
    txIds.push(...txs);
    steps.push({ step: "swap", status: "done", detail: `${amountInMax} WETH into at least ${minOut} USDC on Uniswap v3`, url: uniscan(txs.at(-1)!) });
  }
  emit("execute", "Morpho: repay the whole position by shares");
  const r = await repayAll(key, me, swapBlock);
  txIds.push(...r.txs);
  const after = await debtOf(me, r.block);
  steps.push({ step: "repay", status: "done", detail: `repaid ${(Number(r.repaidUsdc) / 1e6).toFixed(4)} USDC on Morpho; debt now ${(Number(after.debtUsdc) / 1e6).toFixed(4)} USDC`, url: uniscan(r.txs.at(-1)!) });
  const h = await logDecision({ kind: "swap", decisionId: plan.id, reason: steps.map((x) => `${x.step}:${x.status}`).join(","), txIds }).catch(() => null);
  const out = { steps, hcsSeq: h?.sequence, debtAfterUsdc: Number(after.debtUsdc) / 1e6 };
  emit("execute", "Repayment steps finished", out);
  return out;
}
