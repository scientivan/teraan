// Third goal: "Prepare a loan repayment" on Hedera testnet.
//   plan:    read the USDC debt on Bonzo and a fresh SaucerSwap quote, buy repay.teraan.eth over
//            x402, then recheck the seller's swap size against the wallet's own quote.
//   execute: swap HBAR into the repayment USDC on SaucerSwap with the seller's minimum output,
//            then call Bonzo repay if the account has debt there.
// The debt amount comes from Bonzo when the account has a loan. This account cannot open one on
// Bonzo testnet (deposit reverts with CALLER_NOT_AUTHORIZED), so the demo plans a stated amount
// and skips the repay call with that reason. Paying with HBAR keeps the USDC the exposure mandate
// is watching untouched.
import { randomUUID } from "node:crypto";
import { formatUnits, type Hex } from "viem";
import { readListing } from "../ens/read";
import { purchase } from "../buyer/purchase";
import { accountIdFor } from "../hedera/client";
import { logDecision } from "../hedera/hcs";
import { quote, swapExactHbarIn, hederaTxIdFromHash } from "../hedera/saucerswap";
import { repayUsdc, usdcDebt } from "../hedera/bonzo";
import { ENS_RESOLVER } from "../sellers/registry";
import type { AgentEvent, Purchase } from "./types";

const MAX_AGE_SEC = 600;
const env = (n: string) => { const v = process.env[n]; if (!v) throw new Error(`Missing ${n}`); return v; };

export type RepayPlan = {
  id: string; createdAt: string; debtUsdc: number; debtSource: "bonzo" | "stated";
  hbarPerUsdc: number; purchase: Purchase;
  answer?: { repayAmount: number; shortfall: number; swap: { amountInMax: number; minOut: number } | null };
  walletOutUsdc?: number; verdict: "approve" | "keep" | "no_answer"; reason: string;
};

export async function planRepay(opts: { statedDebtUsdc: number; baseUrl?: string; emit?: (e: AgentEvent) => void }): Promise<RepayPlan> {
  const emit = (phase: string, message: string, data?: unknown) => opts.emit?.({ at: new Date().toISOString(), phase, message, data });
  const id = `repay-${Date.now().toString(36)}-${randomUUID().slice(0, 4)}`;
  const me = env("BUYER_WALLET") as Hex;
  const bonzoDebt = await usdcDebt(me).catch(() => 0);
  const debtSource = bonzoDebt > 0 ? "bonzo" : "stated";
  const debtUsdc = bonzoDebt > 0 ? bonzoDebt : opts.statedDebtUsdc;
  emit("snapshot", bonzoDebt > 0 ? `Bonzo shows ${bonzoDebt.toFixed(4)} USDC variable debt` : `Bonzo shows no debt for this account (it cannot open a loan on Bonzo testnet), so the stated ${debtUsdc} USDC is planned`);
  const per1 = Number(formatUnits(await quote("WHBAR", "USDC", 10n * 100_000_000n), 6)) / 10;
  const hbarPerUsdc = 1 / per1;
  emit("snapshot", `SaucerSwap quote: 1 USDC costs about ${hbarPerUsdc.toFixed(3)} HBAR`);

  let listing = await readListing("repay.teraan.eth", env("ENS_VERIFIER_WALLET") as Hex, ENS_RESOLVER);
  if (opts.baseUrl) listing = { ...listing, endpoint: listing.endpoint.replace(/^https?:\/\/[^/]+/, opts.baseUrl) };
  emit("market", `Asking ${listing.name} v${listing.version} (${listing.price}) to size the repayment`);
  const r = await purchase({
    listing, buyerAccountId: await accountIdFor(me), buyerKey: env("BUYER_KEY"),
    input: { debtAsset: "USDC", debtAmount: debtUsdc, walletBalance: 0, payWith: "HBAR", pricePerUnit: hbarPerUsdc, maxSlippageBps: 100, bufferBps: 20, venue: "saucerswap_v2" },
  });
  const failed = r.checks.filter((c) => !c.ok).map((c) => c.id);
  const h = await logDecision({ kind: r.accepted ? "purchase_accepted" : "purchase_rejected", decisionId: id, listing: listing.name, version: listing.version, reason: r.accepted ? "all checks passed" : `failed: ${failed.join(",")}`, digest: r.receipt?.responseSha256, txIds: r.settlementTx ? [r.settlementTx] : [] }).catch(() => null);
  const p: Purchase = { listing: listing.name, service: listing.service, priceHbar: Number(listing.price.replace(/\s*HBAR/i, "")), accepted: r.accepted, refusedBy: r.refusedBy, checks: r.checks, settlementTx: r.settlementTx, result: r.output?.result, explanation: r.output?.explanation, hcsSeq: h?.sequence, status: r.status, paymentTxId: r.paymentTxId };
  emit("purchase", r.accepted ? `${listing.name} accepted, fee settled` : `${listing.name} refused (${failed.join(", ")}), no fee paid`, p);
  const base = { id, createdAt: new Date().toISOString(), debtUsdc, debtSource: debtSource as RepayPlan["debtSource"], hbarPerUsdc, purchase: p };
  if (!r.accepted) return { ...base, verdict: "no_answer", reason: "no verified answer, nothing is prepared" };

  // Wallet re-check: the swap must cover the debt and the seller's HBAR cap must buy at least minOut now.
  const ans = r.output!.result as RepayPlan["answer"];
  if (!ans?.swap) return { ...base, answer: ans, verdict: "keep", reason: "the seller found no shortfall, nothing to swap" };
  const out = Number(formatUnits(await quote("WHBAR", "USDC", BigInt(Math.floor(ans.swap.amountInMax * 1e8))), 6));
  const covers = ans.swap.minOut >= debtUsdc - 1e-6;
  const ok = covers && out >= ans.swap.minOut;
  const reason = !covers ? `the swap minimum ${ans.swap.minOut} USDC does not cover the debt ${debtUsdc}`
    : out < ans.swap.minOut ? `${ans.swap.amountInMax} HBAR buys only ${out.toFixed(4)} USDC now, below the minimum ${ans.swap.minOut}`
    : `${ans.swap.amountInMax} HBAR buys ${out.toFixed(4)} USDC now, above the minimum ${ans.swap.minOut} and the debt ${debtUsdc}`;
  emit("plan", `Wallet check: ${reason}`);
  return { ...base, answer: ans, walletOutUsdc: out, verdict: ok ? "approve" : "keep", reason };
}

export async function executeRepay(plan: RepayPlan, emitFn?: (e: AgentEvent) => void) {
  const emit = (phase: string, message: string, data?: unknown) => emitFn?.({ at: new Date().toISOString(), phase, message, data });
  if (plan.verdict !== "approve" || !plan.answer?.swap) throw new Error("the wallet did not approve this plan");
  const age = (Date.now() - Date.parse(plan.createdAt)) / 1000;
  if (age > MAX_AGE_SEC) throw new Error(`plan is ${age.toFixed(0)} s old, max ${MAX_AGE_SEC} s; plan again`);
  const me = env("BUYER_WALLET") as Hex, key = ("0x" + env("BUYER_KEY").replace(/^0x/, "")) as Hex;
  const { amountInMax, minOut } = plan.answer.swap;
  emit("execute", `SaucerSwap: swap ${amountInMax} HBAR into at least ${minOut} USDC`);
  const s = await swapExactHbarIn({ privateKey: key, tokenOut: "USDC", amountInTinybar: BigInt(Math.floor(amountInMax * 1e8)), minOut: BigInt(Math.floor(minOut * 1e6)), recipient: me });
  if (s.status !== "success") throw new Error(`swap failed ${s.hash}`);
  const steps = [{ step: "swap", status: "done", detail: `${amountInMax} HBAR into at least ${minOut} USDC`, url: `https://hashscan.io/testnet/transaction/${(await hederaTxIdFromHash(s.hash)) ?? s.hash}` }];
  const debt = await usdcDebt(me).catch(() => 0);
  if (debt > 0) {
    const txs = await repayUsdc(key, plan.answer.repayAmount);
    steps.push({ step: "repay", status: "done", detail: `repaid ${debt.toFixed(4)} USDC on Bonzo`, url: `https://hashscan.io/testnet/tx/${txs.at(-1)}` });
  } else {
    steps.push({ step: "repay", status: "skipped", detail: "no Bonzo debt on this account; Bonzo testnet refuses its deposits (CALLER_NOT_AUTHORIZED)", url: "https://hashscan.io/testnet/tx/0xb2c1f53a440fc679e770e2a984b3ef6c276b1a327899c286f2b4d6078834cbb3" });
  }
  const h = await logDecision({ kind: "swap", decisionId: plan.id, reason: steps.map((x) => `${x.step}:${x.status}`).join(","), txIds: [s.hash] }).catch(() => null);
  const out = { steps, hcsSeq: h?.sequence };
  emit("execute", "Repayment steps finished", out);
  return out;
}
