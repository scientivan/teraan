"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { RerangePlan } from "@/lib/agent/rerange";
import type { RepayPlan } from "@/lib/agent/repay";
import Link from "next/link";
import {
  ArrowLeftRight, Bell, Wallet, BadgeCheck, Ban, Bot, Brain, Calculator, CircleDashed, FileSearch, Gauge, HelpCircle, Landmark,
  Loader2, Play, Radio, Scale, ScrollText, ShieldCheck, Stamp, Store, Waves, XCircle,
} from "lucide-react";
import type { AgentEvent, Budget, Decision, OfferVerdict, Plan, Purchase, Question } from "@/lib/agent/types";
import type { Execution } from "@/lib/agent/execute";
import { Coins, Layers } from "lucide-react";
import { postSse } from "@/lib/ui/sse";
import { runWalletFlow, useWallet, type Sent } from "@/lib/ui/wallet";
import { readFeeAuth } from "@/lib/ui/fee";
import { ScheduleCard } from "@/components/schedule-card";
import type { TxReq } from "@/lib/wallet/exec";
import { GAS_UNITS, HBAR_IN_UNITS } from "@/lib/agent/policy";
import { Clock3, Signature } from "lucide-react";
import { saveRun, useMandate } from "@/lib/ui/store";
import { Button, ButtonLink, Card, CardHead, Chip, Explain, ExtLink, Note, PageHead, Row, fmt, short } from "@/components/ui";
import { BrandMark, brandIcon } from "@/components/brand";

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
      <CardHead icon={brandIcon("gemini")} title="Gemini proposes, the wallet checks" text="The model decides whether to buy, from whom, and which plan to take. Wallet code recomputes every number and overrides anything outside the mandate." />
    </Card>
  );
}

function QuestionCard({ q }: { q: Question }) {
  return (
    <Card>
      <div className="m-1 flex flex-col gap-2 md:flex-row">
        <PlanBox plan={q.planIfLo} title={`If ${q.unknown} is ${fmt(q.bounds.lo)}`} />
        <PlanBox plan={q.planIfHi} title={`If ${q.unknown} is ${fmt(q.bounds.hi)}`} />
      </div>
      <CardHead icon={q.material ? HelpCircle : BadgeCheck} title={q.material ? "Worth paying for an answer" : "Public data is enough"}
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
            <span className="text-[13.5px] font-bold">{o.name}</span>
            <span className="text-[12.5px] text-ink-2">{o.reason}</span>
            <span className="ml-auto text-[13px] font-semibold tnum">{o.priceHbar} HBAR</span>
          </div>
        ))}
      </div>
      <CardHead icon={brandIcon("ens")} title="Choosing a seller on ENS" text="Verified, covers the question, fits the budget. The cheapest such offer wins." />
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
              <div className="flex flex-col items-center text-center leading-tight"><Stamp size={22} aria-hidden /><span className="text-[11px] font-extrabold uppercase tracking-wide">Settled</span><span className="text-[11px] font-bold tnum">{p.priceHbar} HBAR</span></div>
            </div>
          ) : (
            <div className="grid size-24 place-items-center rounded-full border-[3px] border-dashed border-red bg-card/90 text-red">
              <div className="flex flex-col items-center text-center leading-tight"><Ban size={22} aria-hidden /><span className="text-[11px] font-extrabold uppercase tracking-wide">No fee</span><span className="text-[11px] font-bold">refused</span></div>
            </div>
          )}
        </div>
      </div>
      <CardHead icon={Scale} title={`${p.listing}, ${p.accepted ? "accepted and paid" : "refused before payment"}`}
        text={p.accepted
          ? <>All {p.checks.length} checks passed, so the x402 payment settled. {p.settlementTx && <ExtLink href={`https://hashscan.io/testnet/transaction/${p.settlementTx}`}>See it on HashScan</ExtLink>}</>
          : p.status === "ambiguous" ? <>The response was lost after payment was signed. The agent checked Hedera and retried once with the same signed transfer, so it cannot be paid twice.</>
          : <>A check failed, so the signed payment was never submitted. The buyer keeps its HBAR.</>} />
      {p.explanation && <div className="px-3 pb-3"><Note icon={Brain} title="Seller's answer, explained by its model">{p.explanation}</Note></div>}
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
      <CardHead icon={brandIcon("hbar")} title="Budget for expertise" text="A price is reserved before the payment is signed. It counts as paid only after settlement, and is released if the seller is refused." />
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

function ExposureAgent({ tabs }: { tabs: ReactNode }) {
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

  if (!mandate.approvedAt) {
    return (
      <>
        <PageHead icon={Bot} title="Agent" text="The agent works only inside a confirmed mandate." />
        {tabs}
        <Card className="max-w-xl"><CardHead icon={ShieldCheck} title="Confirm a mandate first" text="Set the exposure cap, trading limits, and the budget for expertise, then confirm it." /><div className="px-3 pb-3"><ButtonLink href="/app/mandate">Open the mandate</ButtonLink></div></Card>
      </>
    );
  }

  return (
    <>
      <PageHead icon={Bot} title="Agent" text={`Mandate revision ${mandate.revision}. Cap ${mandate.goal.maxUnits} units, budget ${mandate.serviceBudget.perSessionHbar} HBAR for expertise.`}
        right={<Button icon={state === "deciding" ? Loader2 : Play} onClick={start} disabled={state === "deciding" || state === "executing"}>{state === "deciding" ? "Working" : events.length ? "Run again" : "Run the agent"}</Button>} />
      {tabs}
      {err && <div className="mb-4"><Note icon={Gauge} title="Something failed" tone="amber">{err}</Note></div>}

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="flex flex-col gap-4">
          {!events.length && (
            <Card><CardHead icon={Bot} title="What happens when you press run" text="The agent reads both chains, tries to decide from public data, and pays for an expert answer only when that answer could change what it does. Payment settles only after the seller's proof checks pass." /></Card>
          )}
          {!events.length && <ScheduleCard mandate={mandate} />}
          {budget && <BudgetCard b={budget} />}
          {q1 && <QuestionCard q={q1} />}
          {aiSteps.length > 0 && <AiCard steps={aiSteps} />}
          {d?.outcome === "notify" && <Note icon={Bell} title="Notify only">Your mandate says to tell you and not to prepare trades. The plan above is what the agent would do. Change the answer on the Mandate page to allow it.</Note>}
          {offers[0] && <Offers v={offers[0]} />}
          {purchases.filter((p) => p.service === "stress_test").map((p, i) => <PurchaseCard key={`s${i}`} p={p} />)}
          {d && d.questions[1] && <QuestionCard q={d.questions[1]} />}
          {offers[1] && <Offers v={offers[1]} />}
          {purchases.filter((p) => p.service === "exit_plan").map((p, i) => <PurchaseCard key={`e${i}`} p={p} />)}
          {d && (
            <Card>
              <div className="m-1 flex flex-col gap-2 md:flex-row">
                <PlanBox plan={d.planBefore} title="Before buying, safe on public data" />
                <PlanBox plan={d.planAfter} title="After verified answers" />
              </div>
              <CardHead icon={FileSearch} title={d.outcome === "act" ? "Plan ready for your approval" : d.outcome === "hold" ? "No trade needed" : d.outcome === "notify" ? "The cap is at risk, as you asked to be told" : "Needs a human decision"}
                text={<>Fees paid {d.feesPaidHbar} HBAR. {d.narrative}</>} />
              {d.outcome === "act" && !exec && d.mandate.revision !== mandate.revision && (
                <div className="mx-3 mb-3 panel flex gap-2.5 p-3" role="status">
                  <ShieldCheck size={16} className="mt-0.5 shrink-0 text-amber" aria-hidden />
                  <p className="text-[13.5px] text-ink-2"><b className="text-ink">The mandate changed after this plan.</b> This plan was made under revision {d.mandate.revision} and the mandate is now revision {mandate.revision}, so it can no longer be approved. Run the agent again.</p>
                </div>
              )}
              {d.outcome === "act" && !exec && d.mandate.revision === mandate.revision && <ApprovalDetails d={d} signer={isWallet ? `your wallet ${short(owner!.uniWallet, 4)}` : "demo wallets, after the passcode"} />}
              {d.outcome === "act" && (exec || d.mandate.revision === mandate.revision) && (
                <div className="flex flex-wrap items-center gap-3 px-3 pb-3">
                  {!isWallet && <><label htmlFor="passcode" className="sr-only">Demo passcode</label>
                  <input id="passcode" type="password" autoComplete="off" placeholder="Demo passcode" value={passcode} onChange={(e) => setPasscode(e.target.value)}
                    className="h-[38px] w-40 rounded-[10px] border border-line bg-card px-3 text-[14px] font-semibold outline-none focus:border-blue" /></>}
                  <Button icon={state === "executing" ? Loader2 : isWallet ? Signature : BadgeCheck} onClick={approve} disabled={state !== "decided" || !!exec}>{state === "executing" ? "Waiting for the wallet" : exec ? "Executed" : isWallet ? (sentN ? "Continue in your wallet" : "Approve in your wallet") : "Approve and execute"}</Button>
                  <span className="text-[12.5px] text-ink-2">{isWallet ? "Your wallet asks you to sign each trade. Uniswap goes first, then the agent re-reads both chains and sizes the SaucerSwap trade from what happened." : "Trades move testnet funds from the demo wallets, so the public demo asks for a passcode. Connect your own wallet to sign trades yourself."}<Explain term="Two approvals">Confirming the mandate only lets the agent buy answers. Trades need this second approval, after the plan and fresh quotes are shown.</Explain></span>
                </div>
              )}
              {txs.length > 0 && (
                <div className="panel mx-3 mb-3">
                  {txs.map(({ t, hash }) => <Row key={t.label} icon={t.chain === "unichain" ? brandIcon("uniswap") : brandIcon("saucerswap")} label={t.detail} value={hash ? <ExtLink href={t.chain === "unichain" ? `https://sepolia.uniscan.xyz/tx/${hash}` : `https://hashscan.io/testnet/transaction/${hash}`}>{short(hash, 4)}</ExtLink> : "waiting for signature"} />)}
                </div>
              )}
            </Card>
          )}
          {exec && (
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
              <CardHead icon={ArrowLeftRight} title="Executed in stages" text={<>Projected peak after trades {exec.residualAfter ?? "unknown"} units. <Link className="font-semibold text-blue-ink underline" href="/app/receipts">All receipts</Link></>} />
            </Card>
          )}
        </div>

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
            {(state === "deciding" || state === "executing") && <div className="flex items-center gap-2 px-3 py-2 text-[12.5px] text-ink-2"><Loader2 size={14} className="animate-spin" aria-hidden />working</div>}
          </div>
          <CardHead icon={brandIcon("hedera")} title="Live log" text="Every verdict also goes to a public Hedera topic, without the mandate or any private input." />
        </Card>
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
      <CardHead icon={brandIcon("hedera")} title="Live log" text="Every verdict also goes to a public Hedera topic, without any private input." />
    </Card>
  );
}

function LpRangeAgent({ tabs }: { tabs: ReactNode }) {
  const [mandate] = useMandate();
  const feeAuth = useFeeAuth(mandate.id);
  const [events, setEvents] = useState<AgentEvent[]>([]);
  const [signed, setSigned] = useState<{ plan: RerangePlan; mac: string } | null>(null);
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
        if (ev === "plan") setSigned(data as { plan: RerangePlan; mac: string });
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
  return (
    <>
      <PageHead icon={Bot} title="Agent" text="Reset the range of a small Uniswap test position. The main demo position is never touched."
        right={<Button icon={state === "planning" ? Loader2 : Play} onClick={plan} disabled={state === "planning" || state === "executing"}>{state === "planning" ? "Working" : p ? "Plan again" : "Plan the range"}</Button>} />
      {tabs}
      {err && <div className="mb-4"><Note icon={Gauge} title="Something failed" tone="amber">{err}</Note></div>}
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="flex flex-col gap-4">
          {!events.length && <Card><CardHead icon={brandIcon("uniswap")} title="What happens when you press plan" text="The agent reads the position, buys one answer from lprange.teraan.eth, and checks the suggested range with its own math under the same ETH shocks. It offers the trade only if the worst case gets better." /></Card>}
          {purchaseEv && <PurchaseCard p={purchaseEv} />}
          {p && (
            <Card>
              <div className="m-1 grid gap-2 md:grid-cols-2">
                <div className="panel p-3"><p className="text-[12.5px] font-semibold text-ink-2">Now, #{p.tokenId}</p><p className="text-[17px] font-extrabold tnum">{fmt(p.current.pa, 0)} to {fmt(p.current.pb, 0)}</p><p className="text-[13px] text-ink-2">Worst-case USDC <b className="text-ink tnum">{fmt(p.current.worstUsdc)}</b></p></div>
                <div className="panel p-3"><p className="text-[12.5px] font-semibold text-ink-2">Suggested by the seller</p><p className="text-[17px] font-extrabold tnum">{p.recommended ? `${fmt(p.recommended.priceLower, 0)} to ${fmt(p.recommended.priceUpper, 0)}` : "No answer"}</p><p className="text-[13px] text-ink-2">Worst-case USDC <b className="text-ink tnum">{p.worstNewUsdc !== undefined ? fmt(p.worstNewUsdc) : "unknown"}</b></p></div>
              </div>
              <CardHead icon={FileSearch} title={p.verdict === "approve" ? "Range ready for your approval" : "The wallet keeps the current range"} text={<>Wallet check: {p.reason}. Price now {fmt(p.current.p, 0)} USDC per WETH.</>} />
              {p.verdict === "approve" && !result && (
                <div className="flex flex-wrap items-center gap-3 px-3 pb-3">
                  {!isWallet && <><label htmlFor="lp-passcode" className="sr-only">Demo passcode</label>
                  <input id="lp-passcode" type="password" autoComplete="off" placeholder="Demo passcode" value={passcode} onChange={(e) => setPasscode(e.target.value)} className="h-[38px] w-40 rounded-[10px] border border-line bg-card px-3 text-[14px] font-semibold outline-none focus:border-blue" /></>}
                  <Button icon={state === "executing" ? Loader2 : BadgeCheck} onClick={approve} disabled={state !== "planned"}>{state === "executing" ? "Waiting" : isWallet ? (sentN ? "Continue in your wallet" : "Approve in your wallet") : "Approve and reset"}</Button>
                  <span className="text-[12.5px] text-ink-2">Closes the position and mints the new range with a 1% slippage floor.</span>
                </div>
              )}
            </Card>
          )}
          {result && (
            <Card>
              <div className="panel m-1">
                {result.txs.map((t, i) => (
                  <div key={t.hash} className="flex items-center gap-3 border-b border-line-soft px-3 py-2.5 last:border-0"><Waves size={16} className="text-blue" aria-hidden /><span className="text-[13.5px] font-bold">{i === 0 ? "Close the old range" : "Mint the new range"}</span><span className="ml-auto text-[12.5px]"><ExtLink href={t.url}>Uniscan</ExtLink></span></div>
                ))}
              </div>
              <div className="px-3"><Chip tone="blue">Testnet execution</Chip></div>
              <CardHead icon={brandIcon("uniswap")} title={`New position #${result.newTokenId}`} text={<>Logged on Hedera{result.hcsSeq ? `, topic message ${result.hcsSeq}` : ""}.</>} />
            </Card>
          )}
        </div>
        <LiveLog events={events} busy={state === "planning" || state === "executing"} />
      </div>
    </>
  );
}

function RepayAgent({ tabs }: { tabs: ReactNode }) {
  const [mandate] = useMandate();
  const feeAuth = useFeeAuth(mandate.id);
  const [events, setEvents] = useState<AgentEvent[]>([]);
  const [signed, setSigned] = useState<{ plan: RepayPlan; mac: string } | null>(null);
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
        if (ev === "plan") setSigned(data as { plan: RepayPlan; mac: string });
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
  return (
    <>
      <PageHead icon={Bot} title="Agent" text="Repay a real USDC loan on Morpho, Unichain Sepolia. The agent swaps WETH on Uniswap only for the USDC the wallet is short."
        right={<Button icon={state === "planning" ? Loader2 : Play} onClick={plan} disabled={state === "planning" || state === "executing"}>{state === "planning" ? "Working" : p ? "Plan again" : "Plan the repayment"}</Button>} />
      {tabs}
      {err && <div className="mb-4"><Note icon={Gauge} title="Something failed" tone="amber">{err}</Note></div>}
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="flex flex-col gap-4">
          <Card>
            <div className="panel m-1 flex items-center gap-3 p-3">
              <Coins size={16} className="text-ink-3" aria-hidden />
              <p className="flex-1 text-[13.5px] text-ink-2"><span className="block font-semibold text-ink">The debt is read from the chain</span>Morpho holds a USDC loan for this wallet, backed by WETH. Nothing here is typed in by hand.</p>
            </div>
            <CardHead icon={brandIcon("morpho")} title="Loan on Morpho Blue, Unichain Sepolia" text="Morpho has no Unichain Sepolia deployment, so Teraan deployed the official Morpho Blue code there. Its price comes from our Uniswap pool, which is fine for a testnet and unsafe for real money." />
          </Card>
          {purchaseEv && <PurchaseCard p={purchaseEv} />}
          {p && (
            <Card>
              <div className="m-1 grid gap-2 md:grid-cols-3">
                <div className="panel p-3"><p className="text-[12.5px] font-semibold text-ink-2">Debt on Morpho, wallet holds {fmt(p.walletUsdc, 2)} USDC</p><p className="text-[17px] font-extrabold tnum">{fmt(p.debtUsdc, 4)} USDC</p></div>
                <div className="panel p-3"><p className="text-[12.5px] font-semibold text-ink-2">Seller says swap at most</p><p className="text-[17px] font-extrabold tnum">{p.answer?.swap ? `${fmt(p.answer.swap.amountInMax, 6)} WETH` : "Nothing"}</p></div>
                <div className="panel p-3"><p className="text-[12.5px] font-semibold text-ink-2">Uniswap quote for that WETH</p><p className="text-[17px] font-extrabold tnum">{p.walletOutUsdc !== undefined ? `${fmt(p.walletOutUsdc, 4)} USDC` : "Unknown"}</p></div>
              </div>
              <CardHead icon={FileSearch} title={p.verdict === "approve" ? "Repayment ready for your approval" : "Nothing to execute"} text={<>Wallet check: {p.reason}.</>} />
              {p.verdict === "approve" && !result && (
                <div className="flex flex-wrap items-center gap-3 px-3 pb-3">
                  {!isWallet && <><label htmlFor="rp-passcode" className="sr-only">Demo passcode</label>
                  <input id="rp-passcode" type="password" autoComplete="off" placeholder="Demo passcode" value={passcode} onChange={(e) => setPasscode(e.target.value)} className="h-[38px] w-40 rounded-[10px] border border-line bg-card px-3 text-[14px] font-semibold outline-none focus:border-blue" /></>}
                  <Button icon={state === "executing" ? Loader2 : BadgeCheck} onClick={approve} disabled={state !== "planned"}>{state === "executing" ? "Waiting" : isWallet ? (sentN ? "Continue in your wallet" : "Approve in your wallet") : "Approve and repay"}</Button>
                </div>
              )}
            </Card>
          )}
          {result && (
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
              <CardHead icon={brandIcon("morpho")} title="Repayment steps" text={<>Logged on Hedera{result.hcsSeq ? `, topic message ${result.hcsSeq}` : ""}.</>} />
            </Card>
          )}
        </div>
        <LiveLog events={events} busy={state === "planning" || state === "executing"} />
      </div>
    </>
  );
}

type Goal = "exposure" | "lp" | "repay";
const GOALS: { id: Goal; label: string; icon: typeof Bot }[] = [
  { id: "exposure", label: "Limit stablecoin exposure", icon: ShieldCheck },
  { id: "lp", label: "Reset the LP range", icon: brandIcon("uniswap") },
  { id: "repay", label: "Repay the loan", icon: brandIcon("morpho") },
];

export default function AgentPage() {
  const [goal, setGoal] = useState<Goal>("exposure");
  useEffect(() => {
    const g = new URLSearchParams(window.location.search).get("goal");
    if (g === "lp" || g === "repay") setGoal(g);
  }, []);
  const tabs = (
    <div role="tablist" aria-label="Goal" className="segmented mb-4 w-fit">
      {GOALS.map((g) => (
        <button key={g.id} role="tab" aria-selected={goal === g.id} onClick={() => { setGoal(g.id); window.history.replaceState(null, "", g.id === "exposure" ? "/app/agent" : `/app/agent?goal=${g.id}`); }}
          aria-pressed={goal === g.id} className="inline-flex items-center gap-2">
          <g.icon size={16} aria-hidden />{g.label}
        </button>
      ))}
    </div>
  );
  if (goal === "lp") return <LpRangeAgent tabs={tabs} />;
  if (goal === "repay") return <RepayAgent tabs={tabs} />;
  return <ExposureAgent tabs={tabs} />;
}
