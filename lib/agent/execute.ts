// Staged execution after user approval: Uniswap first, confirm, re-read both chains, recompute
// what Hedera still needs, then SaucerSwap. Stops if the new need exceeds what was approved.
import type { Hex } from "viem";
import { logDecision } from "../hedera/hcs";
import { quote, swapExactTokenForHbar, hederaTxIdFromHash } from "../hedera/saucerswap";
import { quoteUsdcToWeth, reduceUsdcOnUniswap } from "../uniswap/unichain";
import { demoTokenId } from "./decide";
import { guardPlan, type GuardCheck } from "./guard";
import { otherUsdc, round, scopeSnapshot } from "./policy";
import { takeSnapshot } from "./snapshot";
import { checkTx, hashInError } from "../wallet/receipts";
import type { AgentEvent, Decision, Snapshot } from "./types";

export type ExecStep = { chain: string; action: string; status: "done" | "skipped" | "stopped" | "failed"; detail: string; txs: { hash: string; url: string }[] };
export type Execution = { decisionId: string; guard: GuardCheck[]; steps: ExecStep[]; residualAfter?: number; hcsSeq?: string };

const key = (name: string) => ("0x" + (process.env[name] || "").replace(/^0x/, "")) as Hex;

export async function execute(d: Decision, approval: { approvedRevision: number; approvedAt: string }, emitFn?: (e: AgentEvent) => void): Promise<Execution> {
  const emit = (phase: string, message: string, data?: unknown) => emitFn?.({ at: new Date().toISOString(), phase, message, data });
  const m = d.mandate, plan = d.planAfter;
  const guard = [
    { id: "outcome", ok: d.outcome === "act", detail: d.outcome === "act" ? "plan was offered for approval" : `decision outcome is ${d.outcome}, nothing to execute` },
    ...guardPlan(plan, m, d.snapshot, approval),
  ];
  const out: Execution = { decisionId: d.id, guard, steps: [] };
  emit("guard", guard.every((g) => g.ok) ? "All guardrails passed" : `Guardrail failed: ${guard.filter((g) => !g.ok).map((g) => g.id).join(", ")}`, guard);
  if (!guard.every((g) => g.ok)) return out;

  const maxBps = m.limits.maxSlippageBps;
  const uni = plan.steps.find((x) => x.chain === "unichain");
  const hed = plan.steps.find((x) => x.chain === "hedera");

  if (uni && uni.action === "remove_lp_and_swap") {
    try {
      const [q] = await quoteUsdcToWeth([uni.swapUsdc]);
      const minOut = q.out * (1 - maxBps / 10000);
      emit("execute", `Uniswap: remove ${(uni.fraction * 100).toFixed(1)}% of LP #${demoTokenId()} and swap ${uni.swapUsdc} USDC to WETH (min ${minOut.toFixed(8)} WETH)`);
      const r = await reduceUsdcOnUniswap(key("EVM_KEY"), demoTokenId(), uni.fraction, uni.swapUsdc, minOut);
      out.steps.push({ chain: "unichain", action: uni.action, status: "done", detail: `removed liquidity ${r.removedLiquidity}`, txs: r.txs.map((h) => ({ hash: h, url: `https://sepolia.uniscan.xyz/tx/${h}` })) });
      emit("execute", "Uniswap step confirmed", out.steps.at(-1));
    } catch (e) {
      // A send may have gone out before the error. Check that hash before calling it failed, and
      // never resend: a pending transaction is reported, and the Hedera step waits for the user.
      const h = hashInError(e);
      const st = h ? await checkTx("unichain", h) : null;
      if (st?.status === "pending") {
        out.steps.push({ chain: "unichain", action: uni.action, status: "stopped", detail: `transaction ${h} still pending; not resent, check it before running again`, txs: [{ hash: h!, url: `https://sepolia.uniscan.xyz/tx/${h}` }] });
        emit("execute", "Uniswap transaction pending; stopping without a retry", out.steps.at(-1));
        return finish(d, out, emit);
      }
      out.steps.push({ chain: "unichain", action: uni.action, status: "failed", detail: String(e).slice(0, 200), txs: h ? [{ hash: h, url: `https://sepolia.uniscan.xyz/tx/${h}` }] : [] });
      emit("execute", "Uniswap step failed; stopping before Hedera", out.steps.at(-1));
      return finish(d, out, emit);
    }
  }

  // Re-read both chains and recompute what Hedera must still do.
  await new Promise((r) => setTimeout(r, 4000));
  const s2 = scopeSnapshot(await takeSnapshot({ buyerEvm: d.snapshot.hedera.evm as Hex, uniWallet: (process.env.EVM_WALLET || "") as Hex, tokenId: demoTokenId() }), m);
  const { peak2, need } = hederaNeed(d, s2);
  out.residualAfter = round(peak2);
  emit("recompute", `After Uniswap: projected peak ${peak2.toFixed(2)} units; Hedera still needs ${need.toFixed(2)} units`, { peak2, need });

  const approvedHedera = hed?.reduceUnits ?? 0;
  if (need <= 0.01) {
    out.steps.push({ chain: "hedera", action: "swap_usdc_hbar", status: "skipped", detail: "no Hedera reduction needed after Uniswap", txs: [] });
  } else if (need > approvedHedera + m.limits.sizeToleranceUnits || !hed) {
    out.steps.push({ chain: "hedera", action: "swap_usdc_hbar", status: "stopped", detail: `needs ${need.toFixed(2)} > approved ${approvedHedera} + tolerance; ask the user again`, txs: [] });
  } else {
    const amount = Math.min(need, s2.hedera.usdc);
    const amountRaw = BigInt(Math.round(amount * 1e6));
    const q = await quote("USDC", "WHBAR", amountRaw);
    const minOut = (q * BigInt(10000 - maxBps)) / 10000n;
    emit("execute", `SaucerSwap: swap ${amount.toFixed(2)} USDC to HBAR (min ${(Number(minOut) / 1e8).toFixed(4)} HBAR)`);
    try {
      const r = await swapExactTokenForHbar({ privateKey: key("BUYER_KEY"), tokenIn: "USDC", amountIn: amountRaw, minOutTinybar: minOut, recipient: d.snapshot.hedera.evm as Hex });
      const txs = await Promise.all(r.hashes.map(async (h) => ({ hash: h, url: `https://hashscan.io/testnet/transaction/${(await hederaTxIdFromHash(h)) ?? h}` })));
      out.steps.push({ chain: "hedera", action: "swap_usdc_hbar", status: r.status === "success" ? "done" : "failed", detail: `${amount.toFixed(2)} USDC`, txs });
      out.residualAfter = round(peak2 - amount);
    } catch (e) {
      const h = hashInError(e);
      const st = h ? await checkTx("hedera", h) : null;
      const url = h ? `https://hashscan.io/testnet/transaction/${h}` : "";
      out.steps.push({ chain: "hedera", action: "swap_usdc_hbar", status: st?.status === "success" ? "done" : st?.status === "pending" ? "stopped" : "failed",
        detail: st?.status === "pending" ? `transaction ${h} still pending; not resent` : st?.status === "success" ? `${amount.toFixed(2)} USDC (confirmed after a lost response)` : String(e).slice(0, 200), txs: h ? [{ hash: h, url }] : [] });
    }
    emit("execute", "SaucerSwap step finished", out.steps.at(-1));
  }
  return finish(d, out, emit);
}

// After the Uniswap step: the LP's USDC at the stress peak scales with the liquidity left, so the
// new peak is the other USDC now plus that share. Hedera must cover whatever is still above the cap.
export function hederaNeed(d: Decision, s2: Snapshot) {
  const uni = d.planAfter.steps.find((x) => x.chain === "unichain");
  const peakLp0 = d.snapshot.unichain.lpUsdc > 0 && uni && uni.chain === "unichain" ? uni.reduceUnits / Math.max(uni.fraction, 1e-9) : 0;
  const peakLpBase = uni ? peakLp0 : d.planAfter.peakExposure - otherUsdc(d.snapshot);
  const peakLp2 = d.snapshot.unichain.lp.L > 0 ? peakLpBase * (s2.unichain.lp.L / d.snapshot.unichain.lp.L) : 0;
  const peak2 = otherUsdc(s2) + peakLp2;
  return { peak2, need: Math.max(0, peak2 - d.mandate.goal.maxUnits) };
}

export async function finish(d: Decision, out: Execution, emit: (p: string, m: string, x?: unknown) => void) {
  const r = await logDecision({ kind: "swap", decisionId: d.id, reason: out.steps.map((s) => `${s.chain}:${s.status}`).join(","), txIds: out.steps.flatMap((s) => s.txs.map((t) => t.hash)).slice(0, 6), residual: out.residualAfter }).catch(() => null);
  out.hcsSeq = r?.sequence;
  if (r) emit("hcs", `HCS swap seq ${r.sequence}`, r);
  return out;
}
