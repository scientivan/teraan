// Execution from the user's own wallet. The server never signs here: it checks the plan against
// the mandate, builds each transaction, and the browser asks the wallet (MetaMask) to sign and
// send it. The flow is a small state machine: the client posts the hashes it has sent so far, the
// server checks their receipts on chain and answers with the next transactions, or with the
// finished execution. Same order as the demo path: Uniswap first, re-read both chains, recompute
// the Hedera leg from what actually happened, then SaucerSwap.
import { encodeFunctionData, maxUint128, parseAbi, type Hex } from "viem";
import { HEDERA_TESTNET, UNICHAIN_SEPOLIA as U } from "../networks";
import { FEE_030, hederaPublic, path, quote, tightGas } from "../hedera/saucerswap";
import { erc20, npmAbi, quoteUsdcToWeth, routerAbi, SWAP_ROUTER02, uniPublic } from "../uniswap/unichain";
import { guardPlan, type GuardCheck } from "../agent/guard";
import { finish, hederaNeed, type ExecStep, type Execution } from "../agent/execute";
import { round, scopeSnapshot } from "../agent/policy";
import { takeSnapshot } from "../agent/snapshot";
import type { Decision } from "../agent/types";
import { checkTx } from "./receipts";
import { MARKET, MORPHO, morphoAbi, debtOf } from "../uniswap/morpho";
import { logDecision } from "../hedera/hcs";
import type { RepayPlan } from "../agent/repay";
import type { RerangePlan } from "../agent/rerange";
import { collectedIn, readPosition, usdcPerEthToTick } from "../uniswap/unichain";

export const CHAIN = { unichain: 1301, hedera: 296 } as const;
export type TxReq = { chain: keyof typeof CHAIN; chainId: number; from: Hex; to: Hex; data: Hex; value: string; gas: string; label: string; detail: string };
export type Sent = { label: string; chain: keyof typeof CHAIN; hash: Hex };
export type WalletStep = { guard: GuardCheck[]; next?: TxReq[]; execution?: Execution; note?: string };

const sauceRouterAbi = parseAbi([
  "function exactInput((bytes path, address recipient, uint256 deadline, uint256 amountIn, uint256 amountOutMinimum) params) payable returns (uint256 amountOut)",
  "function multicall(bytes[] data) payable returns (bytes[] results)",
  "function unwrapWHBAR(uint256 amountMinimum, address recipient) payable",
]);
const uniscan = (h: string) => `https://sepolia.uniscan.xyz/tx/${h}`;
const hashscan = (h: string) => `https://hashscan.io/testnet/transaction/${h}`;
const req = (chain: TxReq["chain"], from: Hex, to: Hex, data: Hex, gas: bigint, label: string, detail: string): TxReq =>
  ({ chain, chainId: CHAIN[chain], from, to, data, value: "0", gas: gas.toString(), label, detail });

export async function walletStep(d: Decision, approvedRevision: number, sent: Sent[]): Promise<WalletStep> {
  const m = d.mandate, plan = d.planAfter, maxBps = m.limits.maxSlippageBps;
  const guard = [
    { id: "outcome", ok: d.outcome === "act", detail: d.outcome === "act" ? "plan was offered for approval" : `decision outcome is ${d.outcome}` },
    ...guardPlan(plan, m, d.snapshot, { approvedRevision, approvedAt: new Date().toISOString() }),
  ];
  // Quote age only gates the first transaction; later steps re-quote on fresh data.
  const gate = sent.length ? guard.filter((g) => g.id !== "quote_age") : guard;
  if (!gate.every((g) => g.ok)) return { guard, note: `Guardrail failed: ${gate.filter((g) => !g.ok).map((g) => g.id).join(", ")}` };

  const uniOwner = (d.snapshot.unichain.wallet ?? "") as Hex, hedOwner = d.snapshot.hedera.evm as Hex;
  const steps: ExecStep[] = [];
  // Every hash the client reports is checked on chain, from the right sender, before going on.
  for (const t of sent) {
    const st = await checkTx(t.chain, t.hash);
    const want = (t.chain === "unichain" ? uniOwner : hedOwner).toLowerCase();
    if (st.status !== "success" || st.from?.toLowerCase() !== want) {
      steps.push({ chain: t.chain, action: t.label, status: st.status === "pending" ? "stopped" : "failed", detail: st.status === "success" ? `sent from ${st.from}, expected ${want}` : `transaction ${st.status}, not resent`, txs: [{ hash: t.hash, url: t.chain === "unichain" ? uniscan(t.hash) : hashscan(t.hash) }] });
      return { guard, execution: await finish(d, { decisionId: d.id, guard, steps }, () => {}) };
    }
  }
  const did = (l: string) => sent.some((t) => t.label === l);
  const uni = plan.steps.find((x) => x.chain === "unichain");
  const hed = plan.steps.find((x) => x.chain === "hedera");

  // ---- Uniswap: remove liquidity + collect, approve if needed, swap with a minimum output ----
  if (uni && uni.chain === "unichain" && !did("uni_swap")) {
    const c = uniPublic(), tokenId = BigInt(d.snapshot.unichain.tokenId), deadline = BigInt(Math.floor(Date.now() / 1000) + 900);
    const pos = await c.readContract({ address: U.positionManager as Hex, abi: npmAbi, functionName: "positions", args: [tokenId] });
    const liq = BigInt(Math.floor(Number(pos[7]) * Math.min(1, Math.max(0, uni.fraction))));
    const calls = [
      encodeFunctionData({ abi: npmAbi, functionName: "decreaseLiquidity", args: [{ tokenId, liquidity: liq, amount0Min: 0n, amount1Min: 0n, deadline }] }),
      encodeFunctionData({ abi: npmAbi, functionName: "collect", args: [{ tokenId, recipient: uniOwner, amount0Max: maxUint128, amount1Max: maxUint128 }] }),
    ];
    const amountIn = BigInt(Math.round(uni.swapUsdc * 1e6));
    const [q] = await quoteUsdcToWeth([uni.swapUsdc]);
    const minOut = BigInt(Math.floor(q.out * (1 - maxBps / 10000) * 1e18));
    const next: TxReq[] = [];
    if (!did("uni_remove")) next.push(req("unichain", uniOwner, U.positionManager as Hex, encodeFunctionData({ abi: npmAbi, functionName: "multicall", args: [calls] }), 500_000n, "uni_remove", `Remove ${(uni.fraction * 100).toFixed(1)}% of LP #${tokenId} and collect`));
    const allowance = await c.readContract({ address: U.usdc as Hex, abi: erc20, functionName: "allowance", args: [uniOwner, SWAP_ROUTER02] });
    if (allowance < amountIn && !did("uni_approve")) next.push(req("unichain", uniOwner, U.usdc as Hex, encodeFunctionData({ abi: erc20, functionName: "approve", args: [SWAP_ROUTER02, 2n ** 255n] }), 100_000n, "uni_approve", "Let the Uniswap router spend USDC"));
    next.push(req("unichain", uniOwner, SWAP_ROUTER02, encodeFunctionData({ abi: routerAbi, functionName: "exactInputSingle", args: [{ tokenIn: U.usdc as Hex, tokenOut: U.weth as Hex, fee: 3000, recipient: uniOwner, amountIn, amountOutMinimum: minOut, sqrtPriceLimitX96: 0n }] }), 400_000n, "uni_swap", `Swap ${uni.swapUsdc} USDC for at least ${(Number(minOut) / 1e18).toFixed(8)} WETH`));
    return { guard, next };
  }

  // ---- Re-read both chains, recompute the Hedera leg from what actually happened ----
  // The public Unichain RPC can lag a few seconds behind the receipt just checked.
  if (did("uni_swap") && !sent.some((t) => t.chain === "hedera")) await new Promise((r) => setTimeout(r, 4000));
  const s2 = scopeSnapshot(await takeSnapshot({ buyerEvm: hedOwner, uniWallet: uniOwner, tokenId: BigInt(d.snapshot.unichain.tokenId) }), m);
  const { peak2, need } = hederaNeed(d, s2);
  for (const t of sent) steps.push({ chain: t.chain, action: t.label, status: "done", detail: "confirmed on chain", txs: [{ hash: t.hash, url: t.chain === "unichain" ? uniscan(t.hash) : hashscan(t.hash) }] });
  const out: Execution = { decisionId: d.id, guard, steps, residualAfter: round(peak2) };
  if (did("hed_swap")) { out.residualAfter = round(peak2); return { guard, execution: await finish(d, out, () => {}) }; }
  const approved = hed?.reduceUnits ?? 0;
  if (need <= 0.01) { steps.push({ chain: "hedera", action: "swap_usdc_hbar", status: "skipped", detail: "no Hedera reduction needed after Uniswap", txs: [] }); return { guard, execution: await finish(d, out, () => {}) }; }
  if (!hed || need > approved + m.limits.sizeToleranceUnits) { steps.push({ chain: "hedera", action: "swap_usdc_hbar", status: "stopped", detail: `needs ${need.toFixed(2)} > approved ${approved} + tolerance; ask the user again`, txs: [] }); return { guard, execution: await finish(d, out, () => {}) }; }

  // ---- SaucerSwap: approve once, then swap USDC to HBAR with a minimum output ----
  const amount = Math.min(need, s2.hedera.usdc), amountRaw = BigInt(Math.round(amount * 1e6));
  const token = HEDERA_TESTNET.tokens.USDC.evm as Hex, router = HEDERA_TESTNET.saucerswapV2.swapRouter.evm as Hex;
  const allowance = await hederaPublic.readContract({ address: token, abi: erc20, functionName: "allowance", args: [hedOwner, router] });
  if (allowance < amountRaw) {
    const data = encodeFunctionData({ abi: erc20, functionName: "approve", args: [router, 10n ** 15n] });
    return { guard, next: [req("hedera", hedOwner, token, data, await tightGas(hedOwner, token, data, 0n, 1_000_000n), "hed_approve", "Let the SaucerSwap router spend USDC")] };
  }
  const q = await quote("USDC", "WHBAR", amountRaw);
  const minOut = (q * BigInt(10000 - maxBps)) / 10000n;
  const deadline = BigInt(Math.floor(Date.now() / 1000) + 600);
  const swap = encodeFunctionData({ abi: sauceRouterAbi, functionName: "exactInput", args: [{ path: path("USDC", "WHBAR", FEE_030), recipient: router, deadline, amountIn: amountRaw, amountOutMinimum: minOut }] });
  const unwrap = encodeFunctionData({ abi: sauceRouterAbi, functionName: "unwrapWHBAR", args: [minOut, hedOwner] });
  const data = encodeFunctionData({ abi: sauceRouterAbi, functionName: "multicall", args: [[swap, unwrap]] });
  return { guard, next: [req("hedera", hedOwner, router, data, await tightGas(hedOwner, router, data, 0n, 1_500_000n), "hed_swap", `Swap ${amount.toFixed(2)} USDC for at least ${(Number(minOut) / 1e8).toFixed(4)} HBAR`)] };
}

// ---------- Loan repayment from the user's wallet (Morpho Blue on Unichain Sepolia) ----------

export type RepayWalletStep = { next?: TxReq[]; result?: { steps: { step: string; status: string; detail: string; url: string }[]; hcsSeq?: string; debtAfterUsdc: number }; note?: string };

export async function walletRepayStep(plan: RepayPlan, sent: Sent[]): Promise<RepayWalletStep> {
  if (plan.verdict !== "approve" || !plan.answer) return { note: "the wallet did not approve this plan" };
  const age = (Date.now() - Date.parse(plan.createdAt)) / 1000;
  if (!sent.length && age > 600) return { note: `plan is ${age.toFixed(0)} s old, max 600 s; plan again` };
  const me = (plan.borrower ?? "") as Hex, c = uniPublic();
  let lastBlock = 0n;
  for (const t of sent) {
    const st = await checkTx("unichain", t.hash);
    if (st.status !== "success" || st.from?.toLowerCase() !== me.toLowerCase()) return { note: `${t.label} ${t.hash} is ${st.status}${st.status === "success" ? ` but sent from ${st.from}` : ""}; nothing else is sent` };
    if (st.block && st.block > lastBlock) lastBlock = st.block;
  }
  const did = (l: string) => sent.some((t) => t.label === l);
  const sw = plan.answer.swap;
  if (sw && !did("swap")) {
    const amountIn = BigInt(Math.floor(sw.amountInMax * 1e18)), minOut = BigInt(Math.floor(sw.minOut * 1e6));
    const next: TxReq[] = [];
    const al = await c.readContract({ address: U.weth as Hex, abi: erc20, functionName: "allowance", args: [me, SWAP_ROUTER02] });
    if (al < amountIn && !did("weth_approve")) next.push(req("unichain", me, U.weth as Hex, encodeFunctionData({ abi: erc20, functionName: "approve", args: [SWAP_ROUTER02, 2n ** 255n] }), 100_000n, "weth_approve", "Let the Uniswap router spend WETH"));
    next.push(req("unichain", me, SWAP_ROUTER02, encodeFunctionData({ abi: routerAbi, functionName: "exactInputSingle", args: [{ tokenIn: U.weth as Hex, tokenOut: U.usdc as Hex, fee: 3000, recipient: me, amountIn, amountOutMinimum: minOut, sqrtPriceLimitX96: 0n }] }), 400_000n, "swap", `Swap ${sw.amountInMax} WETH for at least ${sw.minOut} USDC`));
    return { next };
  }
  // Read debt and balance no older than the last confirmed transaction (the RPC can lag).
  let bn = await c.getBlockNumber(); if (bn < lastBlock) bn = lastBlock;
  if (!did("repay")) {
    const d = await debtOf(me, bn);
    if (d.borrowShares === 0n) return { note: "no Morpho debt left on this wallet" };
    const have = await c.readContract({ address: U.usdc as Hex, abi: erc20, functionName: "balanceOf", args: [me], blockNumber: bn });
    if (have < d.debtUsdc + 1n) return { note: `wallet holds ${Number(have) / 1e6} USDC, debt is ${Number(d.debtUsdc) / 1e6}; nothing sent` };
    const next: TxReq[] = [];
    const al = await c.readContract({ address: U.usdc as Hex, abi: erc20, functionName: "allowance", args: [me, MORPHO], blockNumber: bn });
    if (al < d.debtUsdc + d.debtUsdc / 100n + 10n && !did("usdc_approve")) next.push(req("unichain", me, U.usdc as Hex, encodeFunctionData({ abi: erc20, functionName: "approve", args: [MORPHO, d.debtUsdc + d.debtUsdc / 50n + 100n] }), 100_000n, "usdc_approve", "Let Morpho take the repayment USDC"));
    next.push(req("unichain", me, MORPHO, encodeFunctionData({ abi: morphoAbi, functionName: "repay", args: [MARKET, 0n, d.borrowShares, me, "0x"] }), 300_000n, "repay", `Repay the whole loan, about ${(Number(d.debtUsdc) / 1e6).toFixed(4)} USDC`));
    return { next };
  }
  const after = await debtOf(me, bn);
  const steps = sent.map((t) => ({ step: t.label, status: "done", detail: t.label === "repay" ? `debt now ${(Number(after.debtUsdc) / 1e6).toFixed(4)} USDC` : "confirmed on chain", url: uniscan(t.hash) }));
  const h = await logDecision({ kind: "swap", decisionId: plan.id, reason: steps.map((x) => `${x.step}:${x.status}`).join(","), txIds: sent.map((t) => t.hash) }).catch(() => null);
  return { result: { steps, hcsSeq: h?.sequence, debtAfterUsdc: Number(after.debtUsdc) / 1e6 } };
}

// ---------- LP range reset from the user's wallet: close the old position, mint the new range ----------
export type RerangeWalletStep = { next?: TxReq[]; result?: { oldTokenId: string; newTokenId: string; txs: { hash: string; url: string }[]; hcsSeq?: string }; note?: string };

export async function walletRerangeStep(plan: RerangePlan, sent: Sent[]): Promise<RerangeWalletStep> {
  if (plan.verdict !== "approve" || !plan.recommended) return { note: "the wallet did not approve this plan" };
  const me = (plan.owner ?? "") as Hex, c = uniPublic(), npm = U.positionManager as Hex, tokenId = BigInt(plan.tokenId);
  if (!sent.length) {
    const age = (Date.now() - Date.parse(plan.createdAt)) / 1000;
    if (age > 600) return { note: `plan is ${age.toFixed(0)} s old, max 600 s; plan again` };
  }
  for (const t of sent) {
    const st = await checkTx("unichain", t.hash);
    if (st.status !== "success" || st.from?.toLowerCase() !== me.toLowerCase()) return { note: `${t.label} ${t.hash} is ${st.status}; nothing else is sent` };
  }
  const did = (l: string) => sent.find((t) => t.label === l);
  const deadline = BigInt(Math.floor(Date.now() / 1000) + 600);
  const close = did("close");
  if (!close) {
    const pos = await readPosition(tokenId);
    if (!(plan.recommended.priceLower < pos.lp.p && pos.lp.p < plan.recommended.priceUpper)) return { note: `price ${pos.lp.p.toFixed(0)} left the new range; plan again` };
    const calls = [
      ...(pos.liquidityRaw > 0n ? [encodeFunctionData({ abi: npmAbi, functionName: "decreaseLiquidity", args: [{ tokenId, liquidity: pos.liquidityRaw, amount0Min: 0n, amount1Min: 0n, deadline }] })] : []),
      encodeFunctionData({ abi: npmAbi, functionName: "collect", args: [{ tokenId, recipient: me, amount0Max: maxUint128, amount1Max: maxUint128 }] }),
    ];
    return { next: [req("unichain", me, npm, encodeFunctionData({ abi: npmAbi, functionName: "multicall", args: [calls] }), 500_000n, "close", `Close LP #${tokenId} and collect both tokens`)] };
  }
  const { usdc, weth } = await collectedIn(close.hash, tokenId);
  const mint = did("mint");
  if (!mint) {
    const next: TxReq[] = [];
    for (const [t, amt, l] of [[U.usdc, usdc, "approve_usdc"], [U.weth, weth, "approve_weth"]] as const) {
      const al = await c.readContract({ address: t as Hex, abi: erc20, functionName: "allowance", args: [me, npm] });
      if (al < amt && !did(l)) next.push(req("unichain", me, t as Hex, encodeFunctionData({ abi: erc20, functionName: "approve", args: [npm, 2n ** 255n] }), 100_000n, l, `Let the position manager use ${l === "approve_usdc" ? "USDC" : "WETH"}`));
    }
    if (next.length) return { next };
    const tickLower = Math.floor(usdcPerEthToTick(plan.recommended.priceUpper) / 60) * 60;
    const tickUpper = Math.ceil(usdcPerEthToTick(plan.recommended.priceLower) / 60) * 60;
    const params = { token0: U.usdc as Hex, token1: U.weth as Hex, fee: 3000, tickLower, tickUpper, amount0Desired: usdc, amount1Desired: weth, amount0Min: 0n, amount1Min: 0n, recipient: me, deadline };
    const sim = await c.simulateContract({ account: me, address: npm, abi: npmAbi, functionName: "mint", args: [params] });
    const [, , a0, a1] = sim.result;
    const data = encodeFunctionData({ abi: npmAbi, functionName: "mint", args: [{ ...params, amount0Min: (a0 * 9900n) / 10000n, amount1Min: (a1 * 9900n) / 10000n }] });
    return { next: [req("unichain", me, npm, data, 600_000n, "mint", `Mint the new range ${plan.recommended.priceLower.toFixed(0)} to ${plan.recommended.priceUpper.toFixed(0)} USDC per WETH (1% floor)`)] };
  }
  const r = await c.getTransactionReceipt({ hash: mint.hash });
  const transfer = r.logs.find((l) => l.address.toLowerCase() === npm.toLowerCase() && l.topics[0]?.startsWith("0xddf252ad"));
  const newTokenId = transfer?.topics[3] ? BigInt(transfer.topics[3]).toString() : "unknown";
  const h = await logDecision({ kind: "decision", decisionId: plan.id, reason: `rerange ${plan.recommended.widthPct}%: ${plan.reason}`, digest: undefined, txIds: sent.map((t) => t.hash) }).catch(() => null);
  return { result: { oldTokenId: plan.tokenId, newTokenId, txs: sent.map((t) => ({ hash: t.hash, url: uniscan(t.hash) })), hcsSeq: h?.sequence } };
}
