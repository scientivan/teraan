"use client";
import { IdeaField } from "@/components/idea-field";
import { Suspense, useEffect, useRef, useState } from "react";
import type { RerangePlan } from "@/lib/agent/rerange";
import type { RepayPlan } from "@/lib/agent/repay";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeftRight, Bell, Wallet, BadgeCheck, Ban, Bot, Brain, Calculator, CircleDashed, FileSearch, FlaskConical, Gauge, HelpCircle, Landmark,
  Loader2, Play, Radio, Scale, ScrollText, ShieldCheck, Stamp, Store, Waves, XCircle,
} from "lucide-react";
import type { AgentEvent, Budget, Decision, OfferVerdict, Plan, Purchase, Question } from "@/lib/agent/types";
import type { Execution } from "@/lib/agent/execute";
import { Coins } from "lucide-react";
import { postSse } from "@/lib/ui/sse";
import { runWalletFlow, useWallet, type Sent } from "@/lib/ui/wallet";
import { readFeeAuth } from "@/lib/ui/fee";
import { ScheduleCard } from "@/components/schedule-card";
import type { TxReq } from "@/lib/wallet/exec";
import { GAS_UNITS, HBAR_IN_UNITS } from "@/lib/agent/policy";
import { Clock3, Signature } from "lucide-react";
import { saveRun, updateAgentProgress, useAgentProgress, useMandate, type AgentGoal } from "@/lib/ui/store";
import { Button, Card, CardHead, Chip, Explain, ExtLink, Note, PageHead, Row, fmt, short } from "@/components/ui";
import { BrandMark, brandIcon } from "@/components/brand";

import { FlowStepHeading, FlowSteps } from "@/components/flow-steps";
import { MandateEditor } from "./mandate-editor";

type RunStatus = { busy: boolean; ready: boolean; complete: boolean; outcome?: string };
type SignedPlan<T> = { plan: T & { mandateRevision: number }; mac: string };
type RunView = { step: number; onStatus: (status: RunStatus) => void };

function StalePlan() {
  return <Note icon={ShieldCheck} title="Mandate Changed" tone="amber">The mandate changed after this plan. Run the agent again before approving a trade.</Note>;
}

const PHASE_ICON: Record<string, typeof Bot> = {
  snapshot: Radio, public_plan: Calculator, decide_buy: HelpCircle, market: Store, purchase: Scale, hcs: ScrollText,
  fallback: ShieldCheck, budget: Wallet, plan: FileSearch, reasoner: Brain, ai: Brain, guard: ShieldCheck, execute: ArrowLeftRight, recompute: Calculator,
};
const CHECK_LABEL: Record<string, string> = {
  quote_signature: "Harness quote is signed by the attestation root",
  measurement: "Harness code matches its published measurement",
  report_data: "Session key is bound to this buyer's nonce",
  method_hash: "Code that ran matches the hash on ENS",
  model_receipt_signature: "Model receipt is signed by the harness",
  model_version: "Model that answered matches the model on ENS",
  ens_status: "Listing is active on ENS",
  ens_proof: "Verifier signature matches the ENS records",
  tdx_quote: "Intel TDX quote from the Phala CVM is genuine",
};

function PlanBox({ plan, title }: { plan: Plan; title: string }) {
  const tone = !plan.feasible ? "red" : plan.steps.length ? "ink" : "blue";
  return (
    <div className="panel flex flex-1 flex-col p-3">
      <div className="flex items-center gap-2"><span className="text-[12.5px] font-semibold text-ink-2">{title}</span><span className="ml-auto"><Chip tone={tone}>{plan.feasible ? plan.label : "escalate"}</Chip></span></div>
      <p className="mt-2 text-[13px] text-ink-2">Peak <b className="text-ink tnum">{fmt(plan.peakExposure)}</b> units, after plan <b className="text-ink tnum">{fmt(plan.residualExposure)}</b></p>
      {plan.steps.map((s) => (
        <p key={s.chain} className="mt-1 flex items-center gap-2 text-[13px]">{s.chain === "unichain" ? <BrandMark id="uniswap" size={16} /> : <BrandMark id="saucerswap" size={16} />}<span className="font-semibold">{s.chain === "unichain" ? "Uniswap" : "SaucerSwap"}</span><span className="ml-auto tnum">{fmt(s.reduceUnits)} units</span></p>
      ))}
      {!plan.feasible && plan.reason && <p className="mt-1 text-[12.5px] text-red">{plan.reason.split(";")[0]}</p>}
    </div>
  );
}

type AiStep = { step: string; source: "ai" | "policy"; overridden: boolean; note: string; model?: string };
function AiCard({ steps }: { steps: AiStep[] }) {
  const label = (x: string) => x === "buy_stress_test" ? "Buy a stress test?" : x === "buy_exit_plan" ? "Buy an exit plan?" : "Which plan?";
  return (
    <Card>
      <div className="panel m-1">
        {steps.map((a, i) => (
          <div key={i} className="anim-row flex items-start gap-3 border-b border-line-soft px-3 py-2.5 last:border-0">
            <Brain size={16} className="mt-0.5 shrink-0 text-blue" aria-hidden />
            <span className="flex-1"><span className="block text-[13.5px] font-bold">{label(a.step)}</span><span className="block text-[12.5px] text-ink-2">{a.note}</span></span>
            {a.overridden ? <Chip tone="amber" icon={ShieldCheck}>Policy overrode</Chip> : <Chip tone="blue" icon={BadgeCheck}>Passed wallet checks</Chip>}
          </div>
        ))}
      </div>
      <CardHead icon={brandIcon("gemini")} title="Gemini Proposes, the Wallet Checks" text="The model decides whether to buy, from whom, and which plan to take. Wallet code recomputes every number and overrides anything outside the mandate." />
    </Card>
  );
}

function QuestionCard({ q }: { q: Question }) {
  return (
    <Card>
      <div className="m-1 flex flex-col gap-2 md:flex-row">
        <PlanBox plan={q.planIfLo} title={`Lower Estimate · ${fmt(q.bounds.lo)}`} />
        <PlanBox plan={q.planIfHi} title={`Upper Estimate · ${fmt(q.bounds.hi)}`} />
      </div>
      <CardHead icon={q.material ? HelpCircle : BadgeCheck} title={q.material ? "Worth Paying for an Answer" : "Public Data Is Enough"}
        text={<>{q.text} <span className="font-semibold text-ink">{q.material ? "The two cases lead to different actions." : "Both cases lead to the same action."}</span></>}
        right={<Chip tone={q.material ? "blue" : "plain"}>{q.kind === "stress_test" ? "Stress test" : "Exit plan"}</Chip>} />
    </Card>
  );
}

function Offers({ v }: { v: OfferVerdict[] }) {
  return (
    <Card>
      <div className="panel m-1">
        {v.map((o) => (
          <div key={o.name} className="anim-row flex items-center gap-3 border-b border-line-soft px-3 py-2.5 last:border-0">
            {o.reason.startsWith("chosen") ? <BadgeCheck size={16} className="text-blue" aria-hidden /> : o.ok ? <CircleDashed size={16} className="text-ink-3" aria-hidden /> : <Ban size={16} className="text-red" aria-hidden />}
            <Link href={`/app/market/${o.name.replace(/\.teraan\.eth$/, "")}`} className="text-[13.5px] font-bold underline-offset-2 hover:underline">{o.name}</Link>
            <span className="text-[12.5px] text-ink-2">{o.reason}</span>
            <span className="ml-auto text-[13px] font-semibold tnum">{o.priceHbar} HBAR</span>
          </div>
        ))}
      </div>
      <CardHead icon={brandIcon("ens")} title="Choosing a Seller on ENS" text="Verified, covers the question, fits the budget. The cheapest such offer wins." />
    </Card>
  );
}

function PurchaseCard({ p }: { p: Purchase }) {
  return (
    <Card>
      <div className="panel relative m-1 overflow-hidden">
        {p.checks.map((c, i) => (
          <div key={c.id} className="anim-tick flex items-center gap-3 border-b border-line-soft px-3 py-2 last:border-0" style={{ animationDelay: `${i * 140}ms` }}>
            {c.ok ? <BadgeCheck size={16} className="shrink-0 text-blue" aria-label="passed" /> : <XCircle size={16} className="shrink-0 text-red" aria-label="failed" />}
            <span className={`text-[13px] ${c.ok ? "text-ink" : "font-semibold text-red"}`}>{CHECK_LABEL[c.id] ?? c.id}</span>
            {!c.ok && <span className="ml-auto text-[12px] text-red">{c.detail}</span>}
          </div>
        ))}
        <div className="pointer-events-none absolute right-4 top-3" style={{ animationDelay: `${p.checks.length * 140 + 100}ms` }}>
          {p.accepted ? (
            <div className="anim-stamp grid size-24 place-items-center rounded-full border-[3px] border-blue bg-card/90 text-blue" style={{ animationDelay: `${p.checks.length * 140 + 100}ms` }}>
              <div className="flex flex-col items-center text-center leading-tight"><Stamp size={22} aria-hidden /><span className="text-xs font-extrabold uppercase tracking-wide">Settled</span><span className="text-xs font-bold tnum">{p.priceHbar} HBAR</span></div>
            </div>
          ) : (
            <div className="grid size-24 place-items-center rounded-full border-[3px] border-dashed border-red bg-card/90 text-red">
              <div className="flex flex-col items-center text-center leading-tight"><Ban size={22} aria-hidden /><span className="text-xs font-extrabold uppercase tracking-wide">No fee</span><span className="text-xs font-bold">refused</span></div>
            </div>
          )}
        </div>
      </div>
      <CardHead icon={Scale} title={`${p.listing}, ${p.accepted ? "Accepted and Paid" : "Refused Before Payment"}`}
        text={p.accepted
          ? <>All {p.checks.length} checks passed, so the x402 payment settled.<Explain term="x402">The payment protocol lets the agent pay for an individual answer after it verifies the seller’s proof.</Explain> {p.settlementTx && <ExtLink href={`https://hashscan.io/testnet/transaction/${p.settlementTx}`}>See it on HashScan</ExtLink>}</>
          : p.status === "ambiguous" ? <>The response was lost after payment was signed. The agent checked Hedera and retried once with the same signed transfer, so it cannot be paid twice.</>
          : <>A check failed, so the signed payment was never submitted. The buyer keeps its HBAR.</>} />
      {p.explanation && <div className="px-3 pb-3"><Note icon={Brain} title="Seller’s Answer, Explained by Its Model">{p.explanation}</Note></div>}
    </Card>
  );
}

function BudgetCard({ b }: { b: Budget }) {
  const pct = (x: number) => `${Math.min(100, (x / Math.max(b.limitHbar, 1e-9)) * 100)}%`;
  return (
    <Card>
      <div className="panel m-1 p-3">
        <div className="flex h-3 overflow-hidden rounded-full bg-line-soft" role="img" aria-label={`Paid ${b.paidHbar}, reserved ${b.reservedHbar}, left ${b.leftHbar} of ${b.limitHbar} HBAR`}>
          <div className="h-full bg-blue transition-[width] duration-500" style={{ width: pct(b.paidHbar) }} />
          <div className="h-full bg-ink-3 transition-[width] duration-500" style={{ width: pct(b.reservedHbar) }} />
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {[["Session limit", b.limitHbar], ["Reserved", b.reservedHbar], ["Paid", b.paidHbar], ["Left", b.leftHbar]].map(([k, v]) => (
            <div key={k as string} className="rounded-lg bg-card px-2.5 py-2"><p className="text-[12px] font-semibold text-ink-2">{k}</p><p className="text-[17px] font-extrabold tnum">{v} <span className="text-[12px] font-semibold text-ink-3">HBAR</span></p></div>
          ))}
        </div>
      </div>
      <CardHead icon={brandIcon("hbar")} title="Budget for Expertise" text="A price is reserved before the payment is signed. It counts as paid only after settlement, and is released if the seller is refused." />
    </Card>
  );
}

// What the user is about to approve: every trade with its minimum output, the network fee estimate,
// fees already paid for answers, how the risk changes, and until when the quotes are valid.
function ApprovalDetails({ d, signer }: { d: Decision; signer: string }) {
  const until = Date.parse(d.snapshot.takenAt) + d.mandate.limits.quoteMaxAgeSec * 1000;
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const left = Math.max(0, Math.round((until - now) / 1000));
  const gas = d.planAfter.steps.reduce((a, x) => a + GAS_UNITS[x.chain], 0);
  return (
    <div className="panel mx-3 mb-3">
      {d.planAfter.steps.map((x) => (
        <Row key={x.chain} icon={x.chain === "unichain" ? brandIcon("uniswap") : brandIcon("saucerswap")}
          label={x.chain === "unichain" ? `Uniswap, Unichain Sepolia. Remove ${(x.fraction * 100).toFixed(1)}% of LP #${d.snapshot.unichain.tokenId}, swap ${fmt(x.swapUsdc)} USDC` : `SaucerSwap, Hedera testnet. Swap ${fmt(x.amountUsdc)} USDC`}
          value={x.chain === "unichain" ? `at least ${x.minOutWeth.toFixed(6)} WETH` : `at least ${fmt(x.minOutHbar, 3)} HBAR`} />
      ))}
      <Row icon={Gauge} label="Network fees, estimated from measured receipts" value={`about ${fmt(gas, 3)} units (${fmt(gas / HBAR_IN_UNITS, 3)} HBAR)`} />
      <Row icon={Store} label="Already paid for expert answers" value={`${d.feesPaidHbar} HBAR`} />
      <Row icon={ShieldCheck} label="Peak USDC under the stress, before and after" value={`${fmt(d.planAfter.peakExposure)} to ${fmt(d.planAfter.residualExposure)} units`} />
      <Row icon={Clock3} label="Quotes valid for" value={left > 0 ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}` : "expired, run again"} />
      <Row icon={Signature} label="Signed by" value={signer} />
    </div>
  );
}

// The signed fee authorisation for this mandate, if the user opened a fee account on the Mandate page.
function useFeeAuth(mandateId: string) {
  const w = useWallet();
  const [m] = useMandate();
  const who = m.limits.accounts?.uniWallet ?? w.discovery?.owner?.uniWallet ?? w.accounts[0];
  return readFeeAuth(who, mandateId);
}

function ExposureAgent({ step, onStatus }: RunView) {
  const [mandate] = useMandate();
  const feeAuth = useFeeAuth(mandate.id);
  const [events, setEvents] = useState<AgentEvent[]>([]);
  const [run, setRun] = useState<{ decision: Decision; mac: string } | null>(null);
  const [exec, setExec] = useState<Execution | null>(null);
  const [state, setState] = useState<"idle" | "deciding" | "decided" | "executing" | "done">("idle");
  const [err, setErr] = useState<string | null>(null);
  const [passcode, setPasscode] = useState("");
  const w = useWallet();
  const owner = w.discovery?.owner ?? null;
  const sentRef = useRef<Sent[]>([]);
  const [sentN, setSentN] = useState(0); // sent hashes so far, for the "Continue" label
  const [txs, setTxs] = useState<{ t: TxReq; phase: "ask" | "sent"; hash?: string }[]>([]);
  // Quotes age out; approving a stale plan would only be refused by the wallet guard.
  const [clock, setClock] = useState(() => Date.now());
  useEffect(() => { const t = setInterval(() => setClock(Date.now()), 1000); return () => clearInterval(t); }, []);
  const quoteExpired = !!run && clock > Date.parse(run.decision.snapshot.takenAt) + run.decision.mandate.limits.quoteMaxAgeSec * 1000;

  const q1 = events.find((e) => e.phase === "public_plan")?.data as Question | undefined;
  const aiSteps = events.filter((e) => e.phase === "ai" && e.data).map((e) => e.data as AiStep);
  const offers = events.filter((e) => e.phase === "market" && Array.isArray(e.data)).map((e) => e.data as OfferVerdict[]);
  const purchases = events.filter((e) => e.phase === "purchase" && e.data).map((e) => e.data as Purchase);
  const d = run?.decision;
  const budgetEvents = events.filter((e) => e.phase === "budget" && e.data);
  const budget = budgetEvents.length ? (budgetEvents[budgetEvents.length - 1].data as Budget) : null;

  const start = async () => {
    setEvents([]); setRun(null); setExec(null); setErr(null); setState("deciding"); sentRef.current = []; setSentN(0); setTxs([]);
    try {
      await postSse("/api/agent/decide", { mandate, owner: owner ?? undefined, feeAuth }, (ev, data) => {
        if (ev === "step") setEvents((x) => [...x, data as AgentEvent]);
        if (ev === "decision") { const r = data as { decision: Decision; mac: string }; setRun(r); saveRun({ ...r, savedAt: new Date().toISOString() }); }
        if (ev === "error") setErr((data as { message: string }).message);
      });
    } catch (e) { setErr(String(e)); }
    setState("decided");
  };
  const isWallet = !!(d?.snapshot.unichain.wallet && owner && d.snapshot.unichain.wallet.toLowerCase() === owner.uniWallet.toLowerCase());
  // Wallet path: the server builds each transaction, the user's wallet signs it. Sent hashes are
  // kept, so after a rejection or a wrong account "Continue" resumes without resending anything.
  const approveWallet = async () => {
    if (!run) return;
    setState("executing"); setErr(null);
    const note = (message: string) => setEvents((x) => [...x, { at: new Date().toISOString(), phase: "execute", message }]);
    try {
      const j = await runWalletFlow<{ execution: Execution }>("/api/agent/wallet", { ...run, approvedRevision: mandate.revision }, sentRef.current, (t, phase, hash) => {
        setTxs((x) => phase === "ask" ? [...x, { t, phase }] : x.map((y) => (y.t.label === t.label && !y.hash ? { t, phase, hash } : y)));
        note(phase === "ask" ? `Waiting for your wallet: ${t.detail}` : `Sent ${t.label} ${hash}`);
      });
      setExec(j.execution); saveRun({ ...run, execution: j.execution, savedAt: new Date().toISOString() });
      setState("done");
    } catch (e) { setErr(String((e as { message?: string }).message ?? e)); setSentN(sentRef.current.length); setState("decided"); }
  };
  const approve = async () => {
    if (!run) return;
    if (isWallet) return approveWallet();
    setState("executing"); setErr(null);
    try {
      await postSse("/api/agent/execute", { ...run, approvedRevision: mandate.revision, passcode }, (ev, data) => {
        if (ev === "step") setEvents((x) => [...x, data as AgentEvent]);
        if (ev === "execution") { setExec(data as Execution); saveRun({ ...run, execution: data as Execution, savedAt: new Date().toISOString() }); }
        if (ev === "error") setErr((data as { message: string }).message);
      });
    } catch (e) { setErr(String(e)); }
    setState("done");
  };

  useEffect(() => {
    onStatus({
      busy: state === "deciding" || state === "executing",
      ready: !!d && state !== "deciding",
      complete: !!d && (d.outcome !== "act" || !!exec),
      outcome: d?.outcome,
    });
  }, [d, exec, onStatus, state]);

  if (step < 4) return null;
  return (
    <>
      {step === 4 && <Card>
        <CardHead icon={Bot} title="Check the Portfolio"
          text={`The agent will work within revision ${mandate.revision} of your mandate and buy an answer only if it could change the plan.`}
          right={<Button icon={state === "deciding" ? Loader2 : Play} onClick={start} disabled={state === "deciding" || state === "executing"}>{state === "deciding" ? "Working" : d ? "Run again" : "Run the agent"}</Button>} />
      </Card>}
      {err && <div className="mb-4"><Note icon={Gauge} title="Something Failed" tone="amber">{err}</Note></div>}

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="flex flex-col gap-4">
          {step === 4 && <>
            <details className="glass-tile role-disclosure">
              <summary>Advanced Scheduling</summary>
              <div className="glass-pop mt-2 rounded-xl p-2"><ScheduleCard mandate={mandate} /></div>
            </details>
            {budget && <BudgetCard b={budget} />}
            {q1 && <QuestionCard q={q1} />}
            {aiSteps.length > 0 && <AiCard steps={aiSteps} />}
            {d?.outcome === "notify" && <Note icon={Bell} title="Notify Only">Your mandate asks for a notification when the cap is at risk. Review the suggested plan in the next step. You can change the notification setting in Advanced Settings.</Note>}
            {offers[0] && <Offers v={offers[0]} />}
            {purchases.filter((p) => p.service === "stress_test").map((p, i) => <PurchaseCard key={`s${i}`} p={p} />)}
            {d && d.questions[1] && <QuestionCard q={d.questions[1]} />}
            {offers[1] && <Offers v={offers[1]} />}
            {purchases.filter((p) => p.service === "exit_plan").map((p, i) => <PurchaseCard key={`e${i}`} p={p} />)}
          </>}
          {step === 5 && d && (
            <Card>
              <div className="m-1 flex flex-col gap-2 md:flex-row">
                <PlanBox plan={d.planBefore} title="Plan from Public Data" />
                <PlanBox plan={d.planAfter} title="Plan After Verified Answers" />
              </div>
              <CardHead icon={FileSearch} title={d.outcome === "act" ? "Plan Ready for Your Approval" : d.outcome === "hold" ? "No Trade Needed" : d.outcome === "notify" ? "The Cap Is at Risk" : "Needs a Human Decision"}
                text={<>Fees paid {d.feesPaidHbar} HBAR. {d.narrative}</>} />
              {d.outcome === "act" && !exec && d.mandate.revision !== mandate.revision && (
                <div className="mx-3 mb-3" role="status"><StalePlan /></div>
              )}
              {d.outcome === "act" && !exec && mandate.approvedAt && d.mandate.revision === mandate.revision && <ApprovalDetails d={d} signer={isWallet ? `your wallet ${short(owner!.uniWallet, 4)}` : "Teraan testnet accounts, after the passcode"} />}
              {d.outcome === "act" && !exec && mandate.approvedAt && d.mandate.revision === mandate.revision && (
                <div className="flex flex-wrap items-center gap-3 px-3 pb-3">
                  {!isWallet && <><label htmlFor="passcode" className="sr-only">Operator passcode</label>
                  <input id="passcode" type="password" autoComplete="off" placeholder="Operator passcode" value={passcode} onChange={(e) => setPasscode(e.target.value)}
                    className="h-[38px] w-40 rounded-[10px] border border-line bg-card px-3 text-[14px] font-semibold outline-none focus:border-blue" /></>}
                  <Button icon={state === "executing" ? Loader2 : isWallet ? Signature : BadgeCheck} onClick={approve} disabled={state !== "decided" || !!exec || (quoteExpired && state === "decided")}>{state === "executing" ? "Waiting for the wallet" : exec ? "Executed" : quoteExpired && state === "decided" ? "Quotes expired, run the agent again" : isWallet ? (sentN ? "Continue in your wallet" : "Approve in your wallet") : "Approve and execute"}</Button>
                  <span className="text-[12.5px] text-ink-2">{isWallet ? "Your wallet asks you to sign each trade. Uniswap goes first, then the agent re-reads both chains and sizes the SaucerSwap trade from what happened." : "Trades move testnet funds from Teraan's accounts, so the operator passcode is needed. Connect your own wallet to sign trades yourself."}<Explain term="Two approvals">Confirming the mandate only lets the agent buy answers. Trades need this second approval, after the plan and fresh quotes are shown.</Explain></span>
                </div>
              )}
              {txs.length > 0 && (
                <div className="panel mx-3 mb-3">
                  {txs.map(({ t, hash }) => <Row key={t.label} icon={t.chain === "unichain" ? brandIcon("uniswap") : brandIcon("saucerswap")} label={t.detail} value={hash ? <ExtLink href={t.chain === "unichain" ? `https://sepolia.uniscan.xyz/tx/${hash}` : `https://hashscan.io/testnet/transaction/${hash}`}>{short(hash, 4)}</ExtLink> : "waiting for signature"} />)}
                </div>
              )}
            </Card>
          )}
          {step === 5 && exec && (
            <Card>
              <div className="panel m-1">
                {exec.steps.map((s) => (
                  <div key={s.chain + s.action} className="anim-row flex flex-wrap items-center gap-3 border-b border-line-soft px-3 py-2.5 last:border-0">
                    {s.chain === "unichain" ? <Waves size={16} className="text-blue" aria-hidden /> : <Landmark size={16} className="text-blue" aria-hidden />}
                    <BrandMark id={s.chain === "unichain" ? "uniswap" : "saucerswap"} size={18} /><span className="text-[13.5px] font-bold">{s.chain === "unichain" ? "Uniswap on Unichain" : "SaucerSwap on Hedera"}</span>
                    <Chip tone={s.status === "done" ? "blue" : s.status === "skipped" ? "plain" : "red"}>{s.status}</Chip>
                    <span className="text-[12.5px] text-ink-2">{s.detail}</span>
                    <span className="ml-auto flex gap-3 text-[12.5px]">{s.txs.map((t, i) => <ExtLink key={t.hash} href={t.url}>tx {i + 1}</ExtLink>)}</span>
                  </div>
                ))}
              </div>
              <div className="px-3"><Chip tone="blue">Testnet execution</Chip></div>
              <CardHead icon={ArrowLeftRight} title="Executed in Stages" text={<>Projected peak after trades {exec.residualAfter ?? "unknown"} units. <Link className="font-semibold text-blue-ink underline" href="/app/receipts">All receipts</Link></>} />
            </Card>
          )}
        </div>

        <LiveLog events={events} busy={state === "deciding" || state === "executing"} />
      </div>
    </>
  );
}

function LiveLog({ events, busy }: { events: AgentEvent[]; busy: boolean }) {
  return (
    <Card className="xl:sticky xl:top-4">
      <div className="panel m-1 max-h-[70vh] overflow-auto">
        {events.length === 0 && <p className="p-3 text-[13px] text-ink-2">Steps appear here as the agent works.</p>}
        {events.map((e, i) => {
          const Icon = PHASE_ICON[e.phase] ?? Bot;
          return (
            <div key={i} className="anim-row flex gap-2.5 border-b border-line-soft px-3 py-2 last:border-0">
              <Icon size={15} className="mt-0.5 shrink-0 text-blue" aria-hidden />
              <p className="text-[12.5px] leading-snug text-ink-2"><span className="font-semibold text-ink">{e.phase.replace("_", " ")}</span> {e.message}</p>
            </div>
          );
        })}
        {busy && <div className="flex items-center gap-2 px-3 py-2 text-[12.5px] text-ink-2"><Loader2 size={14} className="animate-spin" aria-hidden />working</div>}
      </div>
      <CardHead icon={brandIcon("hedera")} title="Live Log" text="Every verdict also goes to a public Hedera topic, without any private input." />
    </Card>
  );
}

function LpRangeAgent({ step, onStatus }: RunView) {
  const [mandate] = useMandate();
  const feeAuth = useFeeAuth(mandate.id);
  const [events, setEvents] = useState<AgentEvent[]>([]);
  const [signed, setSigned] = useState<SignedPlan<RerangePlan> | null>(null);
  const [result, setResult] = useState<{ newTokenId: string; txs: { hash: string; url: string }[]; hcsSeq?: string } | null>(null);
  const [state, setState] = useState<"idle" | "planning" | "planned" | "executing" | "done">("idle");
  const [err, setErr] = useState<string | null>(null);
  const [passcode, setPasscode] = useState("");
  const w = useWallet();
  const owner = w.discovery?.owner ?? null;
  const sentRef = useRef<Sent[]>([]);
  const [sentN, setSentN] = useState(0); // sent hashes so far, for the "Continue" label
  const isWallet = !!(signed?.plan.owner && owner && signed.plan.owner.toLowerCase() === owner.uniWallet.toLowerCase());
  const p = signed?.plan;
  const purchaseEv = events.find((e) => e.phase === "purchase" && e.data)?.data as Purchase | undefined;
  const plan = async () => {
    setEvents([]); setSigned(null); setResult(null); setErr(null); setState("planning");
    try {
      sentRef.current = []; setSentN(0);
      await postSse("/api/agent/rerange", { mandateRevision: mandate.revision, owner: owner?.uniWallet, skipTokenId: owner?.tokenId, feeAuth, maxPriceHbar: mandate.serviceBudget.perCallHbar }, (ev, data) => {
        if (ev === "step") setEvents((x) => [...x, data as AgentEvent]);
        if (ev === "plan") setSigned(data as SignedPlan<RerangePlan>);
        if (ev === "error") setErr((data as { message: string }).message);
      });
    } catch (e) { setErr(String(e)); }
    setState("planned");
  };
  const approve = async () => {
    if (!signed) return;
    if (isWallet) {
      setState("executing"); setErr(null);
      try {
        const j = await runWalletFlow<{ result: NonNullable<typeof result> }>("/api/agent/rerange/wallet", { ...signed, mandateRevision: mandate.revision }, sentRef.current, (t, phase, hash) =>
          setEvents((x) => [...x, { at: new Date().toISOString(), phase: "execute", message: phase === "ask" ? `Waiting for your wallet: ${t.detail}` : `Sent ${t.label} ${hash}` }]));
        setResult(j.result); setState("done");
      } catch (e) { setErr(String((e as { message?: string }).message ?? e)); setSentN(sentRef.current.length); setState("planned"); }
      return;
    }
    setState("executing"); setErr(null);
    try {
      await postSse("/api/agent/rerange/execute", { ...signed, passcode, mandateRevision: mandate.revision }, (ev, data) => {
        if (ev === "step") setEvents((x) => [...x, data as AgentEvent]);
        if (ev === "result") setResult(data as typeof result);
        if (ev === "error") setErr((data as { message: string }).message);
      });
    } catch (e) { setErr(String(e)); }
    setState("done");
  };
  useEffect(() => {
    onStatus({ busy: state === "planning" || state === "executing", ready: !!p && state !== "planning", complete: !!p && (p.verdict !== "approve" || !!result) });
  }, [onStatus, p, result, state]);

  useEffect(() => {
    if (p && signed) updateAgentProgress({ plan: { goal: "lp", revision: signed.plan.mandateRevision, complete: p.verdict !== "approve" || !!result } });
  }, [p, signed, result]);

  if (step < 4) return null;
  return (
    <>
      {step === 4 && <Card><CardHead icon={brandIcon("uniswap")} title="Check the Uniswap Position" text="The agent checks whether a new range can reduce the USDC held in your liquidity position."
        right={<Button icon={state === "planning" ? Loader2 : Play} onClick={plan} disabled={state === "planning" || state === "executing"}>{state === "planning" ? "Working" : p ? "Plan again" : "Plan the range"}</Button>} /></Card>}
      {err && <div className="mb-4"><Note icon={Gauge} title="Something Failed" tone="amber">{err}</Note></div>}
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="flex flex-col gap-4">
          {step === 4 && purchaseEv && <PurchaseCard p={purchaseEv} />}
          {step === 5 && p && (
            <Card>
              <div className="m-1 grid gap-2 md:grid-cols-2">
                <div className="panel p-3"><p className="text-[12.5px] font-semibold text-ink-2">Now, #{p.tokenId}</p><p className="text-[17px] font-extrabold tnum">{fmt(p.current.pa, 0)} to {fmt(p.current.pb, 0)}</p><p className="text-[13px] text-ink-2">Worst-case USDC <b className="text-ink tnum">{fmt(p.current.worstUsdc)}</b></p></div>
                <div className="panel p-3"><p className="text-[12.5px] font-semibold text-ink-2">Suggested by the seller</p><p className="text-[17px] font-extrabold tnum">{p.recommended ? `${fmt(p.recommended.priceLower, 0)} to ${fmt(p.recommended.priceUpper, 0)}` : "No answer"}</p><p className="text-[13px] text-ink-2">Worst-case USDC <b className="text-ink tnum">{p.worstNewUsdc !== undefined ? fmt(p.worstNewUsdc) : "unknown"}</b></p></div>
              </div>
              <CardHead icon={FileSearch} title={p.verdict === "approve" ? "Range Ready for Your Approval" : "The Wallet Keeps the Current Range"} text={<>Wallet check. {p.reason}. Price now {fmt(p.current.p, 0)} USDC per WETH.</>} />
              {p.verdict === "approve" && !result && p.mandateRevision !== mandate.revision && <div className="mx-3 mb-3" role="status"><StalePlan /></div>}
              {p.verdict === "approve" && !result && mandate.approvedAt && p.mandateRevision === mandate.revision && (
                <div className="flex flex-wrap items-center gap-3 px-3 pb-3">
                  {!isWallet && <><label htmlFor="lp-passcode" className="sr-only">Operator passcode</label>
                  <input id="lp-passcode" type="password" autoComplete="off" placeholder="Operator passcode" value={passcode} onChange={(e) => setPasscode(e.target.value)} className="h-[38px] w-40 rounded-[10px] border border-line bg-card px-3 text-[14px] font-semibold outline-none focus:border-blue" /></>}
                  <Button icon={state === "executing" ? Loader2 : BadgeCheck} onClick={approve} disabled={state !== "planned"}>{state === "executing" ? "Waiting" : isWallet ? (sentN ? "Continue in your wallet" : "Approve in your wallet") : "Approve and reset"}</Button>
                  <span className="text-[12.5px] text-ink-2">Closes the position and mints the new range with at most 1% slippage.<Explain term="Slippage">The trade fails if prices move enough to put the amount you receive below the agreed minimum.</Explain></span>
                </div>
              )}
            </Card>
          )}
          {step === 5 && result && (
            <Card>
              <div className="panel m-1">
                {result.txs.map((t, i) => (
                  <div key={t.hash} className="flex items-center gap-3 border-b border-line-soft px-3 py-2.5 last:border-0"><Waves size={16} className="text-blue" aria-hidden /><span className="text-[13.5px] font-bold">{i === 0 ? "Close the old range" : "Mint the new range"}</span><span className="ml-auto text-[12.5px]"><ExtLink href={t.url}>Uniscan</ExtLink></span></div>
                ))}
              </div>
              <div className="px-3"><Chip tone="blue">Testnet execution</Chip></div>
              <CardHead icon={brandIcon("uniswap")} title={`New Position #${result.newTokenId}`} text={<>Logged on Hedera{result.hcsSeq ? `, topic message ${result.hcsSeq}` : ""}.</>} />
            </Card>
          )}
        </div>
        <LiveLog events={events} busy={state === "planning" || state === "executing"} />
      </div>
    </>
  );
}

function RepayAgent({ step, onStatus }: RunView) {
  const [mandate] = useMandate();
  const feeAuth = useFeeAuth(mandate.id);
  const [events, setEvents] = useState<AgentEvent[]>([]);
  const [signed, setSigned] = useState<SignedPlan<RepayPlan> | null>(null);
  const [result, setResult] = useState<{ steps: { step: string; status: string; detail: string; url: string }[]; hcsSeq?: string } | null>(null);
  const [state, setState] = useState<"idle" | "planning" | "planned" | "executing" | "done">("idle");
  const [err, setErr] = useState<string | null>(null);
  const [passcode, setPasscode] = useState("");
  const w = useWallet();
  // A connected wallet with a Morpho loan repays its own loan and signs every step itself.
  const borrower = w.discovery?.loanWallet ?? null;
  const sentRef = useRef<Sent[]>([]);
  const [sentN, setSentN] = useState(0); // sent hashes so far, for the "Continue" label
  const p = signed?.plan;
  const isWallet = !!(p?.borrower && borrower && p.borrower.toLowerCase() === borrower.toLowerCase());
  const purchaseEv = events.find((e) => e.phase === "purchase" && e.data)?.data as Purchase | undefined;
  const plan = async () => {
    setEvents([]); setSigned(null); setResult(null); setErr(null); setState("planning"); sentRef.current = []; setSentN(0);
    try {
      await postSse("/api/agent/repay", { mandateRevision: mandate.revision, borrower: borrower ?? undefined, feeAuth, maxPriceHbar: mandate.serviceBudget.perCallHbar }, (ev, data) => {
        if (ev === "step") setEvents((x) => [...x, data as AgentEvent]);
        if (ev === "plan") setSigned(data as SignedPlan<RepayPlan>);
        if (ev === "error") setErr((data as { message: string }).message);
      });
    } catch (e) { setErr(String(e)); }
    setState("planned");
  };
  const approve = async () => {
    if (!signed) return;
    if (isWallet) {
      setState("executing"); setErr(null);
      try {
        const j = await runWalletFlow<{ result: NonNullable<typeof result> }>("/api/agent/repay/wallet", { ...signed, mandateRevision: mandate.revision }, sentRef.current, (t, phase, hash) =>
          setEvents((x) => [...x, { at: new Date().toISOString(), phase: "execute", message: phase === "ask" ? `Waiting for your wallet: ${t.detail}` : `Sent ${t.label} ${hash}` }]));
        setResult(j.result); setState("done");
      } catch (e) { setErr(String((e as { message?: string }).message ?? e)); setSentN(sentRef.current.length); setState("planned"); }
      return;
    }
    setState("executing"); setErr(null);
    try {
      await postSse("/api/agent/repay/execute", { ...signed, passcode, mandateRevision: mandate.revision }, (ev, data) => {
        if (ev === "step") setEvents((x) => [...x, data as AgentEvent]);
        if (ev === "result") setResult(data as typeof result);
        if (ev === "error") setErr((data as { message: string }).message);
      });
    } catch (e) { setErr(String(e)); }
    setState("done");
  };
  useEffect(() => {
    onStatus({ busy: state === "planning" || state === "executing", ready: !!p && state !== "planning", complete: !!p && (p.verdict !== "approve" || !!result) });
  }, [onStatus, p, result, state]);

  useEffect(() => {
    if (p && signed) updateAgentProgress({ plan: { goal: "repay", revision: signed.plan.mandateRevision, complete: p.verdict !== "approve" || !!result } });
  }, [p, signed, result]);

  if (step < 4) return null;
  return (
    <>
      {step === 4 && <Card><CardHead icon={brandIcon("morpho")} title="Check the Morpho Loan" text="The agent reads the balance on chain and plans to swap only what is needed to repay the loan."
        right={<Button icon={state === "planning" ? Loader2 : Play} onClick={plan} disabled={state === "planning" || state === "executing"}>{state === "planning" ? "Working" : p ? "Plan again" : "Plan the repayment"}</Button>} /></Card>}
      {err && <div className="mb-4"><Note icon={Gauge} title="Something Failed" tone="amber">{err}</Note></div>}
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="flex flex-col gap-4">
          {step === 4 && <Card>
            <div className="panel m-1 flex items-center gap-3 p-3">
              <Coins size={16} className="text-ink-3" aria-hidden />
              <p className="flex-1 text-[13.5px] text-ink-2"><span className="block font-semibold text-ink">The debt is read from the chain</span>Morpho holds a USDC loan for this wallet, backed by WETH. Nothing here is typed in by hand.</p>
            </div>
            <CardHead icon={brandIcon("morpho")} title="Loan on Morpho Blue, Unichain Sepolia" text="Morpho has no Unichain Sepolia deployment, so Teraan deployed the official Morpho Blue code there. Its price comes from our Uniswap pool, which is fine for a testnet and unsafe for real money." />
          </Card>}
          {step === 4 && purchaseEv && <PurchaseCard p={purchaseEv} />}
          {step === 5 && p && (
            <Card>
              <div className="m-1 grid gap-2 md:grid-cols-3">
                <div className="panel p-3"><p className="text-[12.5px] font-semibold text-ink-2">Debt on Morpho, wallet holds {fmt(p.walletUsdc, 2)} USDC</p><p className="text-[17px] font-extrabold tnum">{fmt(p.debtUsdc, 4)} USDC</p></div>
                <div className="panel p-3"><p className="text-[12.5px] font-semibold text-ink-2">Seller says swap at most</p><p className="text-[17px] font-extrabold tnum">{p.answer?.swap ? `${fmt(p.answer.swap.amountInMax, 6)} WETH` : "Nothing"}</p></div>
                <div className="panel p-3"><p className="text-[12.5px] font-semibold text-ink-2">Uniswap quote for that WETH</p><p className="text-[17px] font-extrabold tnum">{p.walletOutUsdc !== undefined ? `${fmt(p.walletOutUsdc, 4)} USDC` : "Unknown"}</p></div>
              </div>
              <CardHead icon={FileSearch} title={p.verdict === "approve" ? "Repayment Ready for Your Approval" : "Nothing to Execute"} text={<>Wallet check. {p.reason}.</>} />
              {p.verdict === "approve" && !result && p.mandateRevision !== mandate.revision && <div className="mx-3 mb-3" role="status"><StalePlan /></div>}
              {p.verdict === "approve" && !result && mandate.approvedAt && p.mandateRevision === mandate.revision && (
                <div className="flex flex-wrap items-center gap-3 px-3 pb-3">
                  {!isWallet && <><label htmlFor="rp-passcode" className="sr-only">Operator passcode</label>
                  <input id="rp-passcode" type="password" autoComplete="off" placeholder="Operator passcode" value={passcode} onChange={(e) => setPasscode(e.target.value)} className="h-[38px] w-40 rounded-[10px] border border-line bg-card px-3 text-[14px] font-semibold outline-none focus:border-blue" /></>}
                  <Button icon={state === "executing" ? Loader2 : BadgeCheck} onClick={approve} disabled={state !== "planned"}>{state === "executing" ? "Waiting" : isWallet ? (sentN ? "Continue in your wallet" : "Approve in your wallet") : "Approve and repay"}</Button>
                </div>
              )}
            </Card>
          )}
          {step === 5 && result && (
            <Card>
              <div className="panel m-1">
                {result.steps.map((x) => (
                  <div key={x.step} className="flex flex-wrap items-center gap-3 border-b border-line-soft px-3 py-2.5 last:border-0">
                    <Landmark size={16} className="text-blue" aria-hidden />
                    <BrandMark id={x.step === "swap" ? "uniswap" : "morpho"} size={18} /><span className="text-[13.5px] font-bold">{x.step === "swap" ? "Uniswap swap" : "Morpho repay"}</span>
                    <Chip tone={x.status === "done" ? "blue" : "plain"}>{x.status}</Chip>
                    <span className="text-[12.5px] text-ink-2">{x.detail}</span>
                    <span className="ml-auto text-[12.5px]"><ExtLink href={x.url}>Uniscan</ExtLink></span>
                  </div>
                ))}
              </div>
              <div className="px-3"><Chip tone="blue">Testnet execution</Chip></div>
              <CardHead icon={brandIcon("morpho")} title="Repayment Steps" text={<>Logged on Hedera{result.hcsSeq ? `, topic message ${result.hcsSeq}` : ""}.</>} />
            </Card>
          )}
        </div>
        <LiveLog events={events} busy={state === "planning" || state === "executing"} />
      </div>
    </>
  );
}

const GOALS = [
  { id: "exposure", title: "Limit Stablecoin Exposure", icon: ShieldCheck, text: "Keep the amount of USDC you hold below a limit you choose." },
  { id: "lp", title: "Reset the LP Range", icon: brandIcon("uniswap"), text: "Find a safer price range for your liquidity position on Uniswap." },
  { id: "repay", title: "Repay the Morpho Loan", icon: brandIcon("morpho"), text: "Find out how to get enough USDC to repay your loan." },
] as const;

// Goals planned for later, shown greyed out so users see what the agent will take on next.
const LATER_GOALS = [
  { title: "Keep a Loan Safe", text: "Add collateral or repay before the health factor gets close to liquidation." },
  { title: "Protect Against a Depeg", text: "Move out of a stablecoin when it drifts from its peg." },
  { title: "Rebalance to Target Weights", text: "Keep the portfolio at the mix of assets you set." },
  { title: "Compound LP Fees", text: "Collect earned fees and add them back to the position." },
  { title: "Put Idle USDC to Work", text: "Move unused USDC to the best yield within your risk limits." },
  { title: "Buy ETH on a Schedule", text: "Spread purchases over time instead of buying at once." },
];

const STEP_TITLES = ["Choose a Goal", "Describe Your Goal", "Review and Confirm", "Run the Agent", "Approve the Plan"];
const STEP_TEXT = [
  "Pick what you want the agent to take care of. The figures come from your portfolio.",
  "Write it the way you would tell a person. Gemini turns it into limits you can check.",
  "Read the mandate in plain words and adjust the main numbers. Nothing runs until you confirm.",
  "The agent reads both chains, decides whether an expert answer is worth buying, and builds a plan.",
  "Check the plan and fresh quotes. Funds move only after you approve.",
];

function AgentFlow({ initialGoal, ask }: { initialGoal?: AgentGoal; ask?: string }) {
  const [goal, setGoal] = useState<AgentGoal>(initialGoal ?? "exposure");
  const [chosen, setChosen] = useState(!!ask);
  const [step, setStep] = useState(ask ? 2 : 1);
  const [draftReady, setDraftReady] = useState(false);
  const [typed, setTyped] = useState<string>(); // a goal the user typed, carried into step 2
  const [dirty, setDirty] = useState(false);
  const [run, setRun] = useState<RunStatus>({ busy: false, ready: false, complete: false });
  const [mandate] = useMandate();
  const [progress] = useAgentProgress();
  const confirmation = progress.confirmation;
  const confirmed = !!mandate.approvedAt
    && (confirmation ? confirmation.goal === goal && confirmation.revision === mandate.revision : goal === "exposure");
  const canRun = chosen && confirmed && !dirty;
  // A mandate changed elsewhere (for example a chosen expert added on the Market) is a draft
  // ready to review: it was confirmed before and only needs confirming again.
  const hasDraft = draftReady || (mandate.revision > 1 && !mandate.approvedAt);
  const Component = goal === "lp" ? LpRangeAgent : goal === "repay" ? RepayAgent : ExposureAgent;

  function chooseGoal(next: AgentGoal) {
    if (next !== goal) {
      setGoal(next);
      setDraftReady(false);
      setDirty(false);
      setRun({ busy: false, ready: false, complete: false });
    }
    updateAgentProgress({ goal: next });
  }

  const steps = STEP_TITLES.map((title, i) => {
    const reasons = [
      undefined,
      chosen ? undefined : "Choose a goal first.",
      chosen && (hasDraft || (confirmed && !dirty)) ? undefined : "Draft a mandate from your description first.",
      canRun ? undefined : "Confirm your mandate before running the agent.",
      !canRun ? "Confirm your mandate first." : run.ready ? undefined : "Run the agent to see its plan.",
    ];
    return {
      title,
      done: [chosen, hasDraft || confirmed, confirmed && !dirty, run.ready, run.complete][i],
      locked: step === i + 1 ? undefined : run.busy ? "Wait for the agent to finish." : reasons[i],
    };
  });

  const goalInfo = GOALS.find((g) => g.id === goal)!;
  const valued = steps.map((x, i) => ({ ...x, value: [chosen ? goalInfo.title : undefined, hasDraft || confirmed ? "Drafted from your words" : undefined,
    confirmed && !dirty ? `Revision ${mandate.revision} confirmed` : undefined, run.ready ? "Plan ready" : run.busy ? "Running" : undefined, run.complete ? (run.outcome === "escalate" ? "Needs your decision" : run.outcome === "hold" ? "Nothing to trade" : "Done") : undefined][i] }));
  return (
    <div className="flex flex-col gap-3">
      <PageHead icon={Bot} title="Agent" text="Tell the agent what to protect in plain words. It buys an expert answer only when that answer can change its plan, and every trade waits for your approval." />
      <div className="flow-layout">
        <FlowSteps label="Agent steps" steps={valued} current={step} onSelect={setStep}
          footer={<Link href="/app/eval" className="flex items-center gap-2 text-[12.5px] font-semibold text-ink-2 hover:text-ink"><FlaskConical size={14} aria-hidden />How was this tested?</Link>} />
        <div className="flow-main">
          <section className="glass-tile flow-step-card" key={step}>
            <FlowStepHeading step={step} total={5} title={STEP_TITLES[step - 1]} text={STEP_TEXT[step - 1]} />
            {step === 1 && <>
              <div className="mt-4 grid gap-2 md:grid-cols-3" role="radiogroup" aria-label="Portfolio goals">
                {GOALS.map(({ id, icon: Icon, title, text }) => (
                  <button key={id} type="button" role="radio" aria-checked={goal === id} onClick={() => chooseGoal(id)} className="choice-card flex-col">
                    <Icon size={24} className="shrink-0" aria-hidden />
                    <span><span className="block text-[15px] font-semibold">{title}</span><span className="mt-1 block text-[13px] text-ink-2">{text}</span></span>
                  </button>
                ))}
                {LATER_GOALS.map(({ title, text }) => (
                  <div key={title} className="choice-card choice-later" aria-disabled="true">
                    <span className="min-w-0"><span className="flex flex-wrap items-center gap-x-2 text-[14px] font-semibold">{title}<span className="rounded-full bg-white/10 px-2 py-0.5 text-[11px] font-semibold">Coming later</span></span><span className="mt-0.5 block text-[12.5px] text-ink-2">{text}</span></span>
                  </div>
                ))}
              </div>
              <IdeaField kind="goal" placeholder="For example, keep my loan from being liquidated if ETH drops"
                labels={Object.fromEntries(GOALS.map((g) => [g.id, g.title]))}
                onUse={(id, text) => { chooseGoal(id as AgentGoal); setTyped(text); setChosen(true); setStep(2); }} />
              <div className="flow-actions">
                <Button onClick={() => { chooseGoal(goal); setChosen(true); setStep(2); }}>Continue</Button>
                <span className="text-[13px] text-ink-2">New to liquidity positions?<Explain term="LP">You supply two assets to a trading pool. The price range decides when your assets are available for trades.</Explain></span>
              </div>
            </>}
      <MandateEditor key={`${goal}-${typed ?? ""}`} goal={goal} step={step} initialText={typed ?? ask} onDraft={() => setDirty(true)}
        onTextChange={() => { setDirty(true); setDraftReady(false); }}
        onReview={() => { setDirty(true); setDraftReady(true); setStep(3); }}
        onConfirm={(revision) => { updateAgentProgress({ goal, confirmation: { goal, revision } }); setDraftReady(false); setDirty(false); setStep(4); }}
        onEnd={() => { setDraftReady(false); setDirty(false); setStep(2); }} />
          </section>
      <Component step={step < 4 || !canRun ? 0 : step} onStatus={setRun} />
      {step >= 4 && !canRun && (
        <Card><div className="p-1">{run.ready
          ? <StalePlan />
          : <CardHead icon={ShieldCheck} title="Mandate Needs Confirmation" text="Confirm the current mandate for this goal, then run the agent again." />}
        </div></Card>
      )}
      {step === 4 && run.ready && !run.busy && canRun && (
        <Card className="items-start"><div className="p-2"><Button onClick={() => setStep(5)}>Review the plan</Button></div></Card>
      )}
        </div>
      </div>
    </div>
  );
}

function AgentFromUrl() {
  const params = useSearchParams();
  const value = params.get("goal");
  const ask = params.get("ask")?.slice(0, 600) || undefined;
  const goal = value === "exposure" || value === "lp" || value === "repay" ? value : undefined;
  return <AgentFlow key={`${goal ?? "default"}:${ask ?? ""}`} initialGoal={goal} ask={ask} />;
}

export default function AgentPage() {
  return <Suspense fallback={<Card><PageHead icon={Bot} title="Agent" text="Loading the agent workflow…" /></Card>}><AgentFromUrl /></Suspense>;
}
