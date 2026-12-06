// Second goal: "Reset the LP range". Plan, then execute after approval.
//   plan:    read the test LP position on Unichain, buy lprange.teraan.eth over x402 (fee settles
//            only if the proof checks pass), then recheck the seller's range with the wallet's
//            own LP math under the mandate shocks. The wallet rejects a range that is not better.
//   execute: re-read the price, refuse if the plan is stale or the price left the new range,
//            then close the old position and mint the new range (rerangePosition).
// It uses a separate small position so the main demo position (#418394) is never touched.
import { randomUUID } from "node:crypto";
import { parseAbi, type Hex } from "viem";
import { readListing } from "../ens/read";
import { purchase } from "../buyer/purchase";
import { accountIdFor } from "../hedera/client";
import { logDecision } from "../hedera/hcs";
import { ENS_RESOLVER } from "../sellers/registry";
import { UNICHAIN_SEPOLIA as U } from "../networks";
import { readPosition, rerangePosition, uniPublic } from "../uniswap/unichain";
import { demoTokenId } from "./decide";
import type { AgentEvent, Purchase } from "./types";

const SHOCKS = [-20, -10, 10, 20];
const WIDTHS = [3, 5, 10, 20];
const MAX_AGE_SEC = 600;
const lpUsdc = (L: number, pa: number, pb: number, p: number) => (p <= pa ? 0 : L * (Math.sqrt(Math.min(p, pb)) - Math.sqrt(pa)));
const env = (n: string) => { const v = process.env[n]; if (!v) throw new Error(`Missing ${n}`); return v; };

export type RerangePlan = {
  id: string; createdAt: string; tokenId: string; owner?: string;
  current: { pa: number; pb: number; p: number; valueUsd: number; worstUsdc: number };
  recommended?: { widthPct: number; priceLower: number; priceUpper: number };
  worstNewUsdc?: number; inside?: boolean; better?: boolean;
  purchase: Purchase; verdict: "approve" | "keep" | "no_answer"; reason: string; hcs: string[];
};

// Newest position the wallet owns that still has liquidity, other than the main demo position.
// owner/skip: a connected wallet, and the position the exposure goal uses (never closed here).
export async function testPositionId(owner: Hex = env("EVM_WALLET") as Hex, skip: bigint = demoTokenId()): Promise<bigint> {
  const c = uniPublic();
  const abi = parseAbi(["function balanceOf(address) view returns (uint256)", "function tokenOfOwnerByIndex(address,uint256) view returns (uint256)", "function positions(uint256) view returns (uint96,address,address,address,uint24,int24,int24,uint128,uint256,uint256,uint128,uint128)"]);
  const n = await c.readContract({ address: U.positionManager as Hex, abi, functionName: "balanceOf", args: [owner] });
  for (let i = n - 1n; i >= 0n; i--) {
    const id = await c.readContract({ address: U.positionManager as Hex, abi, functionName: "tokenOfOwnerByIndex", args: [owner, i] });
    if (id === skip) continue;
    const p = await c.readContract({ address: U.positionManager as Hex, abi, functionName: "positions", args: [id] });
    if (p[7] > 0n) return id;
  }
  throw new Error("no second LP position with liquidity to reset (the main position is kept for the exposure goal)");
}

export async function planRerange(opts: { baseUrl?: string; emit?: (e: AgentEvent) => void; owner?: Hex; skipTokenId?: bigint; payer?: { accountId: string; key: string; label: string }; maxPriceHbar?: number }): Promise<RerangePlan> {
  const emit = (phase: string, message: string, data?: unknown) => opts.emit?.({ at: new Date().toISOString(), phase, message, data });
  const id = `lp-${Date.now().toString(36)}-${randomUUID().slice(0, 4)}`;
  const owner = opts.owner ?? (env("EVM_WALLET") as Hex);
  const tokenId = await testPositionId(owner, opts.skipTokenId ?? demoTokenId());
  const pos = await readPosition(tokenId);
  const { L, pa, pb, p } = pos.lp;
  const valueUsd = pos.amounts.usdc + pos.amounts.eth * p;
  const worstUsdc = Math.max(...SHOCKS.map((s) => lpUsdc(L, pa, pb, p * (1 + s / 100))));
  const current = { pa, pb, p, valueUsd, worstUsdc };
  emit("snapshot", `Position #${tokenId}: range ${pa.toFixed(0)} to ${pb.toFixed(0)} at ${p.toFixed(0)} USDC per WETH, worth ${valueUsd.toFixed(2)} USD, worst-case USDC ${worstUsdc.toFixed(2)} under ${SHOCKS.join("/")}%`, current);

  let listing = await readListing("lprange.teraan.eth", env("ENS_VERIFIER_WALLET") as Hex, ENS_RESOLVER);
  if (opts.baseUrl) listing = { ...listing, endpoint: listing.endpoint.replace(/^https?:\/\/[^/]+/, opts.baseUrl) };
  if (opts.maxPriceHbar !== undefined && Number(listing.price.replace(/\s*HBAR/i, "")) > opts.maxPriceHbar) throw new Error(`${listing.name} costs ${listing.price}, above the mandate limit of ${opts.maxPriceHbar} HBAR per answer`);
  const payer = opts.payer ?? { accountId: await accountIdFor(env("BUYER_WALLET")), key: env("BUYER_KEY"), label: "Teraan's testnet buyer account" };
  emit("budget", `Answers are paid from ${payer.label} (${payer.accountId})`);
  emit("market", `Asking ${listing.name} (${listing.price}, models ${listing.model}) which width to use`);
  const r = await purchase({ listing, input: { p, widthsPct: WIDTHS, shocksPct: SHOCKS, depositUsd: valueUsd }, buyerAccountId: payer.accountId, buyerKey: payer.key });
  const failed = r.checks.filter((c) => !c.ok).map((c) => c.id);
  const h1 = await logDecision({ kind: r.accepted ? "purchase_accepted" : "purchase_rejected", decisionId: id, listing: listing.name, version: listing.version, reason: r.accepted ? "all checks passed" : `failed: ${failed.join(",")}`, digest: r.receipt?.responseSha256, txIds: r.settlementTx ? [r.settlementTx] : [] }).catch(() => null);
  const purchaseOut: Purchase = { listing: listing.name, service: listing.service, priceHbar: Number(listing.price.replace(/\s*HBAR/i, "")), accepted: r.accepted, refusedBy: r.refusedBy, checks: r.checks, settlementTx: r.settlementTx, result: r.output?.result, explanation: r.output?.explanation, hcsSeq: h1?.sequence, status: r.status, paymentTxId: r.paymentTxId };
  emit("purchase", r.accepted ? `${listing.name} accepted, fee settled` : `${listing.name} refused (${failed.join(", ")}), no fee paid`, purchaseOut);
  const hcs = [h1?.sequence].filter(Boolean) as string[];
  if (!r.accepted) return { id, createdAt: new Date().toISOString(), tokenId: tokenId.toString(), owner, current, purchase: purchaseOut, verdict: "no_answer", reason: "no verified answer, the range stays as it is", hcs };

  // Wallet re-check with its own math: same deposit, recommended range, same shocks.
  const rec = (r.output!.result as { recommended: { widthPct: number; priceLower: number; priceUpper: number } }).recommended;
  const sa = Math.sqrt(rec.priceLower), sb = Math.sqrt(rec.priceUpper), s0 = Math.sqrt(p);
  const L2 = valueUsd / ((s0 - sa) + (1 / s0 - 1 / sb) * p);
  const worstNewUsdc = Math.max(...SHOCKS.map((s) => lpUsdc(L2, rec.priceLower, rec.priceUpper, p * (1 + s / 100))));
  const inside = rec.priceLower < p && p < rec.priceUpper;
  const better = worstNewUsdc < worstUsdc - 0.01;
  const verdict = inside && better ? "approve" : "keep";
  const reason = !inside ? "the recommended range does not contain the current price"
    : !better ? `worst-case USDC would be ${worstNewUsdc.toFixed(2)}, not lower than ${worstUsdc.toFixed(2)} now`
    : `worst-case USDC drops from ${worstUsdc.toFixed(2)} to ${worstNewUsdc.toFixed(2)}`;
  emit("plan", `Seller recommends a ${rec.widthPct}% range, ${rec.priceLower.toFixed(0)} to ${rec.priceUpper.toFixed(0)}. Wallet check: ${reason}.`);
  return { id, createdAt: new Date().toISOString(), tokenId: tokenId.toString(), owner, current, recommended: rec, worstNewUsdc, inside, better, purchase: purchaseOut, verdict, reason, hcs };
}

export async function executeRerange(plan: RerangePlan, emitFn?: (e: AgentEvent) => void) {
  const emit = (phase: string, message: string, data?: unknown) => emitFn?.({ at: new Date().toISOString(), phase, message, data });
  if (plan.verdict !== "approve" || !plan.recommended) throw new Error("the wallet did not approve this plan");
  const age = (Date.now() - Date.parse(plan.createdAt)) / 1000;
  if (age > MAX_AGE_SEC) throw new Error(`plan is ${age.toFixed(0)} s old, max ${MAX_AGE_SEC} s; plan again`);
  const pos = await readPosition(BigInt(plan.tokenId));
  if (!(plan.recommended.priceLower < pos.lp.p && pos.lp.p < plan.recommended.priceUpper)) throw new Error(`price ${pos.lp.p.toFixed(0)} left the new range; plan again`);
  emit("execute", `Closing #${plan.tokenId} and minting ${plan.recommended.priceLower.toFixed(0)} to ${plan.recommended.priceUpper.toFixed(0)} (1% slippage floor)`);
  const x = await rerangePosition(env("EVM_KEY") as Hex, BigInt(plan.tokenId), plan.recommended.priceLower, plan.recommended.priceUpper, 100);
  const h = await logDecision({ kind: "decision", decisionId: plan.id, reason: `rerange ${plan.recommended.widthPct}%: ${plan.reason}`, digest: undefined, txIds: x.txs }).catch(() => null);
  const out = { oldTokenId: plan.tokenId, newTokenId: x.newTokenId.toString(), txs: x.txs.map((t) => ({ hash: t, url: `https://sepolia.uniscan.xyz/tx/${t}` })), hcsSeq: h?.sequence };
  emit("execute", `Minted #${out.newTokenId}`, out);
  return out;
}
