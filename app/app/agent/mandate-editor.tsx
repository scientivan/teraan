"use client";

import { LaterTag } from "@/components/later";
import { Select } from "@/components/select";
import { useState, type ReactNode } from "react";
import { BadgeCheck, ChevronDown, Clock, Coins, FileCode2, Gauge, LogOut, Route, Settings2, Store, Target, Timer, TrendingUp, Wallet, X, Plus } from "lucide-react";
import { HEDERA_TESTNET, UNICHAIN_SEPOLIA } from "@/lib/networks";
import type { Mandate } from "@/lib/agent/types";
import { DEMO_PRESETS } from "@/lib/agent/presets";
import Link from "next/link";
import { useMandate, type AgentGoal } from "@/lib/ui/store";
import { useWallet } from "@/lib/ui/wallet";
import { useFeeAccount } from "@/lib/ui/fee";
import { placesOf } from "@/lib/agent/policy";
import { Button, Explain, Note, Row, short } from "@/components/ui";
import { BrandMark, brandIcon } from "@/components/brand";

// Fields that are missing, out of range, or contradict each other. Confirm stays off until none are left.
function problems(m: Mandate): Record<string, string> {
  const p: Record<string, string> = {};
  if (!(m.goal.maxUnits > 0)) p.maxUnits = "The cap must be above 0 units.";
  if (!(m.goal.horizonHours > 0)) p.horizonHours = "The horizon must be above zero.";
  if ((m.goal.onBreach ?? "plan") === "plan" && !(m.limits.maxSellUnits > 0)) p.maxSellUnits = "To prepare a plan the agent must be allowed to sell something. Set above 0, or choose notify only.";
  if (!(m.limits.maxSlippageBps > 0) || m.limits.maxSlippageBps > 1000) p.maxSlippageBps = "Slippage must be between 0.01% and 10%.";
  if (m.limits.sizeToleranceUnits < 0) p.sizeToleranceUnits = "Tolerance cannot be negative.";
  if (!placesOf(m).length) p.places = "Pick at least one USDC holding to count.";
  if ((m.goal.trigger?.ethMovePct ?? 0) < 0 || (m.goal.trigger?.ethMovePct ?? 0) > 90) p.ethMovePct = "The trigger must be between 0 and 90%.";
  if (!(m.limits.quoteMaxAgeSec >= 60)) p.quoteMaxAgeSec = "Quotes must be allowed to live at least 60 seconds.";
  if (!((m.limits.decisionDeadlineSec ?? 180) >= 30)) p.decisionDeadlineSec = "The deadline must be at least 30 seconds.";
  if (m.serviceBudget.perCallHbar < 0) p.perCallHbar = "The per answer limit cannot be negative.";
  if (m.serviceBudget.perSessionHbar < 0) p.perSessionHbar = "The session budget cannot be negative.";
  else if (m.serviceBudget.perSessionHbar > 0 && m.serviceBudget.perCallHbar > m.serviceBudget.perSessionHbar) p.perCallHbar = "One answer cannot cost more than the whole session budget.";
  return p;
}

function NumField({ label, value, onChange, unit, icon: Icon, step = 1, help, error, explain }: { label: string; value: number; onChange: (v: number) => void; unit: string; icon: typeof Gauge; step?: number; help: string; error?: string; explain?: ReactNode }) {
  const id = label.replace(/\W+/g, "-").toLowerCase();
  // Keep what the user types as text, so "0." survives until the next digit. A controlled number
  // value would turn "0." back into "0" and make decimals impossible to type.
  const [text, setText] = useState(String(value));
  if (Number(text) !== value && !(text === "" && value === 0)) setText(String(value));
  return (
    <div className="flex flex-wrap items-center gap-3 border-b border-line-soft px-3 py-2.5 last:border-0">
      <Icon size={16} className="shrink-0 text-ink-3" aria-hidden />
      <div className="min-w-32 flex-1"><div className="flex items-center text-[13.5px] font-semibold text-ink"><label htmlFor={id}>{label}</label>{explain && <Explain term={label}>{explain}</Explain>}</div><span id={id + "-help"} className={`block text-[12.5px] ${error ? "font-semibold text-red" : "text-ink-2"}`}>{error ?? help}</span></div>
      <div className={`flex h-[38px] items-center overflow-hidden rounded-[10px] border bg-card focus-within:border-blue ${error ? "border-red" : "border-line"}`}>
        <input id={id} type="number" step={step} value={text} aria-invalid={!!error} aria-describedby={id + "-help"} onChange={(e) => { setText(e.target.value); onChange(Number(e.target.value)); }} className="h-full w-24 bg-transparent px-3 text-right text-[14px] font-semibold tnum outline-none" />
        <span className="border-l border-line-soft px-2.5 text-[12.5px] font-semibold text-ink-3">{unit}</span>
      </div>
    </div>
  );
}

function Switch({ on, label, onClick }: { on: boolean; label: string; onClick: () => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={onClick}
      className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${on ? "bg-blue" : "bg-line"}`}><span className={`absolute top-0.5 size-5 rounded-full bg-white shadow transition-[left] ${on ? "left-[22px]" : "left-0.5"}`} /></button>
  );
}

const PLACES = [
  { id: "hedera", label: "USDC in the Hedera balance", text: "Hedera testnet account", brand: "hedera" },
  { id: "uni_wallet", label: "USDC in the Unichain wallet", text: "Unichain Sepolia account", brand: "unichain" },
  { id: "uni_lp", label: "USDC inside the Uniswap position", text: "Grows when ETH rises", brand: "uniswap" },
] as const;
const NETS = [
  { id: "unichain", label: "Unichain Sepolia, Uniswap", text: "Remove part of the LP and swap USDC to WETH", actions: ["uni_decrease_lp", "uni_swap"], brand: "uniswap" },
  { id: "hedera", label: "Hedera testnet, SaucerSwap", text: "Swap USDC to HBAR", actions: ["saucer_swap"], brand: "saucerswap" },
] as const;

const EXAMPLES = {
  exposure: Object.values(DEMO_PRESETS).map(({ maxUnits, maxSlippageBps }) =>
    `Keep my USDC under ${maxUnits} units for the next 24 hours. Sell at most 150 USDC with up to ${maxSlippageBps / 100}% slippage. Spend at most 1.5 HBAR on advice.`),
  lp: [
    "Find a safer price range for my liquidity position. Spend up to 0.5 HBAR on one answer.",
    "Check whether a new price range will reduce my worst-case USDC exposure.",
    "Find a new price range, with at most 1 HBAR for one answer.",
  ],
  repay: [
    "Plan to repay my USDC loan. Spend up to 0.5 HBAR on one answer.",
    "Use USDC I already have and swap only enough WETH to cover the rest of my loan.",
    "Find a way to clear my loan, with at most 1 HBAR for one answer.",
  ],
};

export function MandateEditor({ goal, step, initialText = "", onDraft, onTextChange, onReview, onConfirm, onEnd }: {
  goal: AgentGoal;
  initialText?: string;
  step: number;
  onDraft: () => void;
  onTextChange: () => void;
  onReview: () => void;
  onConfirm: (revision: number) => void;
  onEnd: () => void;
}) {
  const [saved, setSaved] = useMandate();
  const [draft, setDraft] = useState<Mandate | null>(null);
  const [text, setText] = useState(initialText);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string>();
  const cur = draft ?? saved;
  const bad = problems(cur);
  const path = cur.goal.requiredScenarios.includes("path_replay");
  const places = placesOf(cur);
  const acc = cur.limits.accounts;
  const w = useWallet();
  const opts = w.discovery?.accounts ?? [];
  const feeOwner = acc?.uniWallet ?? w.discovery?.owner?.uniWallet ?? w.accounts[0] ?? null;
  const fee = useFeeAccount(feeOwner, cur.id);

  function edit(change: (mandate: Mandate) => void) {
    const next = structuredClone(cur);
    change(next);
    next.approvedAt = undefined;
    setDraft(next);
    onDraft();
  }

  async function draftMandate() {
    setBusy(true);
    setErr(undefined);
    try {
      const response = await fetch("/api/mandate/draft", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ text, base: cur }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      setDraft(result.mandate);
      onReview();
    } catch (error) {
      setErr(error instanceof Error ? error.message : String(error));
    } finally {
      setBusy(false);
    }
  }

  async function confirm() {
    setBusy(true);
    setErr(undefined);
    try {
      const next = { ...structuredClone(cur), revision: Math.max(cur.revision, saved.revision + 1), approvedAt: new Date().toISOString() };
      if ((next.goal.trigger?.ethMovePct ?? 0) > 0) {
        const price = await fetch("/api/price").then((r) => r.json()).catch(() => null);
        next.goal.trigger = { ethMovePct: next.goal.trigger!.ethMovePct, baselineEthPrice: price?.usdcPerEth, baselineAt: price?.at };
      }
      setSaved(next);
      setDraft(null);
      onConfirm(next.revision);
    } catch (error) {
      setErr(error instanceof Error ? error.message : String(error));
    } finally {
      setBusy(false);
    }
  }

  function endSession() {
    setSaved({ ...structuredClone(saved), approvedAt: undefined, revision: saved.revision + 1 });
    setDraft(null);
    onEnd();
  }

  if (step === 2) return (
    <div className="mt-5 flex flex-col gap-4">
      <form onSubmit={(event) => { event.preventDefault(); if (!busy && text.trim()) void draftMandate(); }}>
        <label htmlFor="goal" className="text-[14px] font-semibold">What should the agent do?</label>
        <textarea id="goal" rows={4} maxLength={600} value={text} placeholder={EXAMPLES[goal][0]} disabled={busy}
          onChange={(event) => { setText(event.currentTarget.value); onTextChange(); }}
          className="flow-input mt-2" />
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <Button type="submit" disabled={busy || !text.trim()} icon={brandIcon("gemini")}>{busy ? "Drafting with Gemini" : "Draft the mandate"}</Button>
          <span className="text-[13px] text-ink-2">Gemini fills in the limits for you to review.</span>
        </div>
        {err && <div className="mt-3" role="alert"><Note icon={Gauge} title="Draft Failed" tone="amber">{err}</Note></div>}
      </form>
      <div>
        <h3 className="mb-2 text-[14px] font-semibold">Or Start from an Example</h3>
        <div className="grid gap-2 md:grid-cols-3">
          {EXAMPLES[goal].map((example) => <button type="button" key={example} disabled={busy}
            onClick={() => { setText(example); onTextChange(); document.getElementById("goal")?.focus(); }}
            className="choice-card text-[13.5px] leading-relaxed">{example}</button>)}
        </div>
      </div>
    </div>
  );

  if (step !== 3) return null;
  const networks = NETS.filter((network) => network.actions.some((action) => cur.limits.allowedActions.includes(action)));
  const trigger = cur.goal.trigger?.ethMovePct ?? 0;
  const subject = goal === "lp" ? "Find a safer price range for the Uniswap position." : "Plan to repay the USDC loan on Morpho.";
  return (
    <div className="mt-5 flex flex-col gap-3">
      <div className="panel space-y-2 p-4 text-[14.5px] leading-relaxed text-ink-2">
        {goal === "exposure" ? <>
          <p>Keep USDC at or below <b>{cur.goal.maxUnits} units</b> across {places.map((place) => ({ hedera: "the Hedera balance", uni_wallet: "the Unichain wallet", uni_lp: "the Uniswap position" })[place]).join(", ") || "the places you select"} for <b>{cur.goal.horizonHours} hours</b>. Test ETH price moves of {cur.goal.stressShocksPct.join(", ")}%{path ? " and historical price paths" : ""}.</p>
          <p>Sell up to <b>{cur.limits.maxSellUnits} USDC</b> with up to <b>{cur.limits.maxSlippageBps / 100}% slippage</b>. {cur.goal.onBreach === "notify" ? "Tell me if the cap is at risk." : "Prepare a plan if the cap is at risk."} Trades require separate approval.</p>
          <p>Spend up to <b>{cur.serviceBudget.perCallHbar} HBAR</b> per answer and <b>{cur.serviceBudget.perSessionHbar} HBAR</b> across the session{cur.serviceBudget.preferred?.length ? <>, paying only <b>{cur.serviceBudget.preferred.map((n) => n.replace(/\.teraan\.eth$/, "")).join(", ")}</b> for the services they offer</> : ""}.</p>
          <p>{networks.length ? <>Allowed trading networks {networks.map((network) => (
            <span key={network.id} className="ml-1 inline-flex items-center gap-1"><BrandMark id={network.brand} size={15} />{network.label}</span>
          ))}.</> : "The agent can report on the position. Trading is off for all networks."}
          {trigger > 0 && <> Start checking when ETH moves {trigger}% from its price at confirmation.</>}</p>
        </> : <>
          <p>{subject} The agent uses the position on chain and can spend up to <b>{cur.serviceBudget.perCallHbar} HBAR</b> on its answer. Review its quote and approve any trade separately.</p>
          <p>This goal uses the budget per answer. The other limits below apply to the stablecoin exposure goal.</p>
        </>}
      </div>
      {goal === "exposure" && <>
        <h3 className="mt-1 text-[14px] font-semibold">Two Questions That Change the Mandate</h3>
        <div className="grid gap-3 md:grid-cols-2">
          {[
            { q: "What should count toward the cap?", picked: places.length === 1 && places[0] === "hedera" ? 1 : 0, options: [
              { title: "Every place the wallet found USDC", text: "Hedera balance, Unichain wallet, and the USDC inside your Uniswap position.", pick: () => edit((x) => { x.goal.places = ["hedera", "uni_wallet", "uni_lp"]; x.goal.scope = undefined; }) },
              { title: "The Hedera balance only", text: "Ignore the Unichain wallet and the Uniswap position.", pick: () => edit((x) => { x.goal.places = ["hedera"]; x.goal.scope = undefined; }) },
            ] },
            { q: "When the cap is at risk, what should the agent do?", picked: cur.goal.onBreach === "notify" ? 1 : 0, options: [
              { title: "Prepare a plan for me to approve", text: "It may buy an expert answer, then shows trades. Nothing moves until you approve.", pick: () => edit((x) => { x.goal.onBreach = "plan"; }) },
              { title: "Only tell me", text: "It reports the risk and stops. No answers bought, no trades prepared.", pick: () => edit((x) => { x.goal.onBreach = "notify"; }) },
            ] },
          ].map((g) => (
            <fieldset key={g.q} className="panel flex flex-col gap-2 p-3">
              <legend className="sr-only">{g.q}</legend>
              <p className="text-[14px] font-semibold" aria-hidden>{g.q}</p>
              {g.options.map((o, i) => (
                <button key={o.title} type="button" role="radio" aria-checked={g.picked === i} onClick={o.pick} className="choice-card">
                  <span className={`mt-0.5 grid size-4 shrink-0 place-items-center rounded-full border-2 ${g.picked === i ? "border-[#8fa7ff]" : "border-ink-3"}`} aria-hidden>{g.picked === i && <span className="size-2 rounded-full bg-[#8fa7ff]" />}</span>
                  <span><span className="block text-[14px] font-semibold">{o.title}</span><span className="mt-0.5 block text-[12.5px] text-ink-2">{o.text}</span></span>
                </button>
              ))}
            </fieldset>
          ))}
        </div>
      </>}
      {<>
        <h3 className="mt-1 text-[14px] font-semibold">Your Favored Experts</h3>
        <div className="panel flex flex-col gap-2 p-3">
          <p className="text-[13px] text-ink-2">{goal !== "exposure"
            ? `This goal asks the one ${goal === "lp" ? "LP range" : "debt repayment"} expert on the Market, so favorites do not change it. They apply when the agent limits stablecoin exposure, where several stress tests and exit plans compete.`
            : cur.serviceBudget.preferred?.length
              ? "For a service one of these experts offers, the agent pays only them. It still buys only when the answer could change its plan."
              : "None favored, so the agent may pay any verified expert, picking the cheapest one that covers the question."}</p>
          <div className="flex flex-wrap items-center gap-2">
            {cur.serviceBudget.preferred?.map((n) => (
              <span key={n} className="inline-flex h-8 items-center gap-1.5 rounded-full bg-white/10 pl-3 pr-1 text-[13px] font-semibold">
                <Link href={`/app/market/${n.replace(/\.teraan\.eth$/, "")}`} className="underline-offset-2 hover:underline">{n}</Link>
                <button type="button" aria-label={`Remove ${n}`} onClick={() => edit((x) => { x.serviceBudget.preferred = (x.serviceBudget.preferred ?? []).filter((y) => y !== n); })} className="grid size-6 place-items-center rounded-full hover:bg-white/15"><X size={13} aria-hidden /></button>
              </span>
            ))}
            <Link href="/app/market" className="inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[13px] font-semibold text-blue-ink hover:bg-white/10"><Plus size={14} aria-hidden />Favor experts in the Market</Link>
          </div>
        </div>
      </>}
      <h3 className="mt-1 text-[14px] font-semibold">The Main Numbers</h3>
      <div className="grid gap-2 md:grid-cols-2">
        <div className="panel">
          <NumField icon={Target} label="Exposure cap" help="Maximum USDC holdings" unit="USDC" value={cur.goal.maxUnits} error={bad.maxUnits} onChange={(v) => edit((x) => { x.goal.maxUnits = v; })} />
          <NumField icon={Clock} label="Horizon" help="How far ahead to test" unit="hours" value={cur.goal.horizonHours} error={bad.horizonHours} onChange={(v) => edit((x) => { x.goal.horizonHours = v; })} explain="This is the time period over which the agent tests changes in your holdings." />
          <NumField icon={Coins} label="Sell limit" help="Most the plan may sell" unit="USDC" value={cur.limits.maxSellUnits} error={bad.maxSellUnits} onChange={(v) => edit((x) => { x.limits.maxSellUnits = v; })} />
        </div>
        <div className="panel">
          <NumField icon={Gauge} label="Slippage limit" help="Largest drop from the quoted price" unit="%" step={0.01} value={cur.limits.maxSlippageBps / 100} error={bad.maxSlippageBps} onChange={(v) => edit((x) => { x.limits.maxSlippageBps = Math.round(v * 100); })} explain="Prices can move while a trade is being sent. The trade fails if it would return less than your limit allows." />
          <NumField icon={Store} label="Budget per answer" help="Most one answer can cost" unit="HBAR" step={0.1} value={cur.serviceBudget.perCallHbar} error={bad.perCallHbar} onChange={(v) => edit((x) => { x.serviceBudget.perCallHbar = v; })} />
          <NumField icon={Coins} label="Budget per session" help="Total for the stablecoin goal" unit="HBAR" step={0.1} value={cur.serviceBudget.perSessionHbar} error={bad.perSessionHbar} onChange={(v) => edit((x) => { x.serviceBudget.perSessionHbar = v; })} />
        </div>
      </div>
      {w.connected && <div className="panel"><Row icon={brandIcon("hedera")} label="Fee account" value={fee.status ? `${fee.status.accountId}, ${fee.status.balanceHbar.toFixed(2)} HBAR` : "Open it from the wallet menu"} /></div>}
      <details className="panel role-disclosure p-3">
        <summary><span className="flex items-center gap-2"><Settings2 size={17} aria-hidden />Advanced Settings</span><ChevronDown size={16} aria-hidden /></summary>
        <div className="mt-3">
          <section className="mt-3">
            <h4 className="px-1 text-[14px] font-semibold">Accounts, Networks, and Assets</h4>
            <p className="px-1 text-[13px] text-ink-2">What counts toward the cap, where the agent may trade, and on which account.</p>
            <div className="mt-2 grid gap-2 lg:grid-cols-3">
              <div className="panel">
                {PLACES.map((pl) => {
                  const on = places.includes(pl.id);
                  return (
                    <div key={pl.id} className="flex items-center gap-3 border-b border-line-soft px-3 py-2.5 last:border-0">
                      <BrandMark id={pl.brand} size={22} />
                      <span className="flex-1"><span className="block text-[13.5px] font-semibold">{pl.label}</span><span className="block text-[12.5px] text-ink-2">{pl.text}</span></span>
                      <Switch on={on} label={pl.label} onClick={() => edit((x) => { const p = placesOf(x).filter((y) => y !== pl.id); x.goal.places = on ? p : [...p, pl.id]; x.goal.scope = undefined; })} />
                    </div>
                  );
                })}
              </div>
              <div className="panel">
                {NETS.map((n) => {
                  const on = n.actions.every((a) => cur.limits.allowedActions.includes(a));
                  return (
                    <div key={n.id} className="flex items-center gap-3 border-b border-line-soft px-3 py-2.5 last:border-0">
                      <BrandMark id={n.brand} size={22} />
                      <span className="flex-1"><span className="block text-[13.5px] font-semibold">{n.label}</span><span className="block text-[12.5px] text-ink-2">{n.text}</span></span>
                      <Switch on={on} label={n.label} onClick={() => edit((x) => { const rest = x.limits.allowedActions.filter((a) => !(n.actions as readonly string[]).includes(a)); x.limits.allowedActions = on ? rest : [...rest, ...n.actions]; })} />
                    </div>
                  );
                })}
                {[["Add collateral", "Top up a loan before it nears liquidation"], ["Bridge", "Move funds between networks within a cap"], ["Limit orders", "Sell only at or above a price you set"]].map(([t, d]) => (
                  <div key={t} aria-disabled="true" className="flex items-center gap-3 border-b border-line-soft px-3 py-2.5 opacity-55 last:border-0">
                    <span className="flex-1"><span className="flex flex-wrap items-center gap-2 text-[13.5px] font-semibold">{t}<LaterTag /></span><span className="block text-[12.5px] text-ink-2">{d}</span></span>
                  </div>
                ))}
              </div>
              <div className="panel">
                <div className="flex items-center gap-3 border-b border-line-soft px-3 py-2.5">
                  <Wallet size={16} className="text-ink-3" aria-hidden />
                  <label htmlFor="acct" className="flex-1"><span className="block text-[13.5px] font-semibold">Account the agent works on</span><span className="block text-[12.5px] text-ink-2">{opts.length ? "Same address on Hedera and Unichain" : "Connect a wallet to pick your own"}</span></label>
                  <Select id="acct" label="Account the agent works on" size="sm" value={acc?.uniWallet ?? ""} disabled={!opts.length}
                    onChange={(v) => edit((x) => { const a = opts.find((y) => y.address === v); x.limits.accounts = a ? { hederaEvm: a.address, uniWallet: a.address, tokenId: a.positions[0]?.tokenId } : undefined; })}
                    options={[{ value: "", label: opts.length ? "Connected wallet" : "Teraan testnet accounts", text: "Chosen automatically" }, ...opts.map((a) => ({ value: a.address, label: short(a.address, 4), text: `${a.positions.length} Uniswap position${a.positions.length === 1 ? "" : "s"}` }))]} />
                </div>
                <div className="flex items-center gap-3 px-3 py-2.5">
                  <BrandMark id="uniswap" size={22} />
                  <label htmlFor="pos" className="flex-1"><span className="block text-[13.5px] font-semibold">Uniswap position</span><span className="block text-[12.5px] text-ink-2">USDC/WETH 0.3% on Unichain</span></label>
                  <Select id="pos" label="Uniswap position" size="sm" value={acc?.tokenId ?? ""} disabled={!acc?.uniWallet}
                    onChange={(v) => edit((x) => { x.limits.accounts = { ...x.limits.accounts, tokenId: v || undefined }; })}
                    options={[...(!acc?.uniWallet ? [{ value: "", label: "Automatic" }] : []), ...(opts.find((a) => a.address === acc?.uniWallet)?.positions ?? []).map((p) => ({ value: p.tokenId, label: `#${p.tokenId}` }))]} />
                </div>
              </div>
            </div>
          </section>

          <h4 className="mt-4 px-1 text-[14px] font-semibold">Timing and Checks</h4>
          <div className="mt-2 grid gap-2 lg:grid-cols-2">
            <div className="panel">
              <NumField icon={TrendingUp} label="Wake-up trigger" help="ETH move from the price at confirmation. 0 checks on every run" unit="%" step={0.5} error={bad.ethMovePct} value={cur.goal.trigger?.ethMovePct ?? 0} onChange={(v) => edit((x) => { x.goal.trigger = { ethMovePct: v }; })} explain="A trigger decides when the agent looks again. It is not the cap. With 5%, the agent waits until ETH is 5% above or below the price recorded when you confirmed. Prices can move past it before any trade." />
              <NumField icon={Route} label="Size tolerance" help="Differences this small do not justify paying" unit="units" error={bad.sizeToleranceUnits} value={cur.limits.sizeToleranceUnits} onChange={(v) => edit((x) => { x.limits.sizeToleranceUnits = v; })} explain="If two possible answers only change a trade by this many units or less, the agent does not pay to find out. After the Uniswap step, the Hedera trade may also differ from the approved size by this much, no more." />
              <NumField icon={Timer} label="Quote age limit" help="Older quotes are refreshed before sizing, and block a trade" unit="sec" step={30} error={bad.quoteMaxAgeSec} value={cur.limits.quoteMaxAgeSec} onChange={(v) => edit((x) => { x.limits.quoteMaxAgeSec = v; })} explain="A quote is a price for a given size at a given moment. Old quotes can be wrong, so the agent re-reads prices when half this time has passed, and refuses to trade on older ones." />
              <div className="flex items-center gap-3 px-3 py-2.5">
                <span className="flex-1 text-[13.5px]">Require tests across a series of prices</span>
                <Switch on={path} label="Replay price paths" onClick={() => edit((x) => { x.goal.requiredScenarios = path ? ["fixed_shock"] : ["fixed_shock", "path_replay"]; })} />
              </div>
              <NumField icon={Clock} label="Decision deadline" help="Answers that cannot arrive and be checked in time are not bought" unit="sec" step={10} error={bad.decisionDeadlineSec} value={cur.limits.decisionDeadlineSec ?? 180} onChange={(v) => edit((x) => { x.limits.decisionDeadlineSec = v; })} />
            </div>
            <div className="panel">
              <Row icon={FileCode2} label="Uniswap position manager" value={short(UNICHAIN_SEPOLIA.positionManager, 4)} />
              <Row icon={FileCode2} label="Uniswap swap router" value={short("0xd1AAE39293221B77B0C71fBD6dCb7Ea29Bb5B166", 4)} />
              <Row icon={FileCode2} label="SaucerSwap router" value={short(HEDERA_TESTNET.saucerswapV2.swapRouter.evm, 4)} />
              <Row icon={FileCode2} label="Morpho Blue, loan repayment only" value={short("0xcd36b06f92fbe259f94280ceb29d73350649ec9e", 4)} />
              <Row icon={FileCode2} label="Tokens" value="USDC, WETH, HBAR" />
            </div>
          </div>
        </div>
      </details>
      {Object.keys(bad).length > 0 && <div role="alert"><Note icon={Gauge} title="Limits to Review" tone="amber">{Object.values(bad).join(" ")}</Note></div>}
      {err && <div role="alert"><Note icon={Gauge} title="Confirmation Failed" tone="amber">{err}</Note></div>}
      <div className="flow-actions mt-1">
        <Button icon={BadgeCheck} onClick={confirm} disabled={busy || Object.keys(bad).length > 0}>{busy ? "Confirming" : "Confirm mandate"}</Button>
        {saved.approvedAt && <Button icon={LogOut} kind="ghost" onClick={endSession} disabled={busy}>End session</Button>}
      </div>
    </div>
  );
}
