"use client";
import { useEffect, useState } from "react";
import { BadgeCheck, Bell, Clock, Coins, FileCheck2, FileCode2, Gauge, Layers, ListChecks, LogOut, Route, Settings2, ShieldCheck, Sparkles, Store, Target, Timer, TrendingUp, Wand2, Wallet } from "lucide-react";
import type { ReactNode } from "react";
import { HEDERA_TESTNET, UNICHAIN_SEPOLIA } from "@/lib/networks";
import type { Mandate } from "@/lib/agent/types";
import { DEFAULT_MANDATE } from "@/lib/agent/defaults";
import { DEMO_PRESETS } from "@/lib/agent/presets";
import { useMandate } from "@/lib/ui/store";
import { useWallet } from "@/lib/ui/wallet";
import { useFeeAccount } from "@/lib/ui/fee";
import { HandCoins, Signature, Undo2 } from "lucide-react";
import { placesOf } from "@/lib/agent/policy";
import { Button, ButtonLink, Card, CardHead, Chip, Explain, Note, PageHead, Row, short } from "@/components/ui";
import { BrandMark } from "@/components/brand";

// Fields that are missing, out of range, or contradict each other. Confirm stays off until none are left.
function problems(m: Mandate): Record<string, string> {
  const p: Record<string, string> = {};
  if (!(m.goal.maxUnits > 0)) p.maxUnits = "The cap must be above 0 units.";
  if (!(m.goal.horizonHours > 0)) p.horizonHours = "The horizon must be at least 1 hour.";
  if ((m.goal.onBreach ?? "plan") === "plan" && !(m.limits.maxSellUnits > 0)) p.maxSellUnits = "To prepare a plan the agent must be allowed to sell something. Set above 0, or choose notify only.";
  if (!(m.limits.maxSlippageBps > 0) || m.limits.maxSlippageBps > 1000) p.maxSlippageBps = "Slippage must be between 1 and 1000 bps.";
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

function Choice({ picked, onPick, icon: Icon, title, text }: { picked: boolean; onPick: () => void; icon: typeof Gauge; title: string; text: string }) {
  return (
    <button type="button" role="radio" aria-checked={picked} onClick={onPick}
      className={`flex w-full items-center gap-3 rounded-[10px] border px-3 py-2.5 text-left transition-colors ${picked ? "border-blue bg-blue-soft" : "border-line bg-card hover:border-ink-3"}`}>
      <Icon size={17} className={picked ? "text-blue" : "text-ink-3"} aria-hidden />
      <span className="flex-1"><span className="block text-[13.5px] font-bold">{title}</span><span className="block text-[12.5px] text-ink-2">{text}</span></span>
      <span className={`grid size-4 place-items-center rounded-full border-2 ${picked ? "border-blue" : "border-line"}`}>{picked && <span className="size-2 rounded-full bg-blue" />}</span>
    </button>
  );
}

function NumField({ label, value, onChange, unit, icon: Icon, step = 1, help, error, explain }: { label: string; value: number; onChange: (v: number) => void; unit: string; icon: typeof Gauge; step?: number; help: string; error?: string; explain?: ReactNode }) {
  const id = label.replace(/\W+/g, "-").toLowerCase();
  return (
    <div className="flex items-center gap-3 border-b border-line-soft px-3 py-2.5 last:border-0">
      <Icon size={16} className="shrink-0 text-ink-3" aria-hidden />
      <label htmlFor={id} className="flex-1"><span className="flex items-center text-[13.5px] font-semibold text-ink">{label}{explain && <Explain term={label}>{explain}</Explain>}</span><span className={`block text-[12.5px] ${error ? "font-semibold text-red" : "text-ink-2"}`}>{error ?? help}</span></label>
      <div className={`flex h-[38px] items-center overflow-hidden rounded-[10px] border bg-card focus-within:border-blue ${error ? "border-red" : "border-line"}`}>
        <input id={id} type="number" step={step} value={value} aria-invalid={!!error} onChange={(e) => onChange(Number(e.target.value))} className="h-full w-24 bg-transparent px-3 text-right text-[14px] font-semibold tnum outline-none" />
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

export default function MandatePage() {
  const [saved, setSaved] = useMandate();
  const [m, setM] = useState<Mandate | null>(null);
  const cur = m ?? saved;
  const edit = (f: (x: Mandate) => void) => { const x = structuredClone(cur); f(x); x.approvedAt = undefined; setM(x); };
  const [text, setText] = useState("Keep my stablecoins under 250 units for the next day even if ETH jumps 20%. Sell at most 150 units, and spend at most 1.5 HBAR on advice.");
  // A goal typed in the header box arrives here through sessionStorage.
  useEffect(() => {
    const take = () => { const g = sessionStorage.getItem("teraan.goalDraft"); if (g) { sessionStorage.removeItem("teraan.goalDraft"); setText(g); document.getElementById("goal")?.focus(); } };
    take(); window.addEventListener("teraan-goal-draft", take);
    return () => window.removeEventListener("teraan-goal-draft", take);
  }, []);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const draft = async () => {
    setBusy(true); setErr(null);
    try {
      const r = await fetch("/api/mandate/draft", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text, base: cur }) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error);
      setM(j.mandate);
    } catch (e) { setErr(String(e).replace(/^Error: /, "")); } finally { setBusy(false); }
  };
  // Confirming records the ETH price now as the trigger's baseline, so "moved 5%" has a fixed start.
  const confirm = async () => {
    const x = { ...structuredClone(cur), revision: (saved.approvedAt && m === null) ? cur.revision : Math.max(cur.revision, saved.revision + 1), approvedAt: new Date().toISOString() };
    if ((x.goal.trigger?.ethMovePct ?? 0) > 0) {
      const p = await fetch("/api/price").then((r) => r.json()).catch(() => null);
      x.goal.trigger = { ethMovePct: x.goal.trigger!.ethMovePct, baselineEthPrice: p?.usdcPerEth, baselineAt: p?.at };
    }
    setSaved(x); setM(null);
  };
  const confirmed = !!cur.approvedAt && m === null;
  const path = cur.goal.requiredScenarios.includes("path_replay");
  const bad = problems(cur);
  const badCount = Object.keys(bad).length;
  const [qStep, setQStep] = useState(0);
  const onBreach = cur.goal.onBreach ?? "plan";
  const scope = cur.goal.scope ?? "all";
  const preset = (k: keyof typeof DEMO_PRESETS) => setM({ ...structuredClone(DEFAULT_MANDATE), goal: { ...DEFAULT_MANDATE.goal, maxUnits: DEMO_PRESETS[k].maxUnits }, limits: { ...DEFAULT_MANDATE.limits, maxSlippageBps: DEMO_PRESETS[k].maxSlippageBps }, revision: saved.revision + 1 });
  const endSession = () => { setSaved({ ...structuredClone(saved), approvedAt: undefined, revision: saved.revision + 1 }); setM(null); };
  const up = Math.max(...cur.goal.stressShocksPct);
  const w = useWallet();
  const places = placesOf(cur);
  const acc = cur.limits.accounts;
  // Accounts the user can name: each connected account with what it holds, plus the demo wallets.
  const opts = (w.discovery?.accounts ?? []);
  // Answers are paid from a fee account that the owner's wallet funds (lib/wallet/fee.ts).
  const feeOwner = acc?.uniWallet ?? w.discovery?.owner?.uniWallet ?? w.accounts[0] ?? null;
  const fee = useFeeAccount(feeOwner, cur.id);

  return (
    <>
      <PageHead icon={FileCheck2} title="Mandate" text="Tell the agent what to protect, what it may do with funds, and how much it may spend on expert answers."
        right={confirmed ? <Chip tone="blue" icon={BadgeCheck}>Confirmed, revision {cur.revision}</Chip> : <Chip tone="amber" icon={Clock}>Draft, not confirmed</Chip>} />

      <div className="grid gap-4 xl:grid-cols-[1.3fr_1fr]">
        <Card>
          <div className="panel m-1 p-3">
            <label htmlFor="goal" className="text-[13.5px] font-bold">Describe the goal in your own words</label>
            <textarea id="goal" rows={3} value={text} onChange={(e) => setText(e.target.value)} className="mt-2 w-full resize-none rounded-[10px] border border-line bg-card p-3 text-[14px] leading-relaxed outline-none focus:border-blue" />
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <Button icon={Wand2} onClick={draft} disabled={busy}>{busy ? "Drafting with Gemini" : "Draft the mandate"}</Button>
              <span className="text-[12.5px] text-ink-2">Gemini fills the fields below. You check every number before confirming.</span>
            </div>
            {err && <div className="mt-2"><Note icon={Gauge} title="Draft failed" tone="amber">{err}</Note></div>}
          </div>
          <div className="panel mx-1 mb-1 grid gap-2 p-2 md:grid-cols-3">
            {(Object.keys(DEMO_PRESETS) as (keyof typeof DEMO_PRESETS)[]).map((k) => (
              <Choice key={k} picked={m !== null && cur.goal.maxUnits === DEMO_PRESETS[k].maxUnits && cur.limits.maxSlippageBps === DEMO_PRESETS[k].maxSlippageBps} onPick={() => preset(k)} icon={k === "easy" ? BadgeCheck : k === "chain" ? Layers : Target} title={DEMO_PRESETS[k].label} text={DEMO_PRESETS[k].text} />
            ))}
          </div>
          <CardHead icon={Sparkles} title="Start from a sentence" text="The draft only changes fields the sentence mentions. Nothing is active until you confirm." />
        </Card>

        <Card>
          <div className="panel m-1 flex-1 p-4 text-[14px] leading-relaxed">
            <p>Keep USDC {places.length === 3 ? "across the Hedera balance, the Unichain wallet, and the Uniswap position" : `in ${places.map((x) => ({ hedera: "the Hedera balance", uni_wallet: "the Unichain wallet", uni_lp: "the Uniswap position" })[x]).join(" and ")}`}{acc?.uniWallet ? <> of account <b>{short(acc.uniWallet, 4)}</b></> : ""} at or below <b className="tnum">{cur.goal.maxUnits} units</b> for <b className="tnum">{cur.goal.horizonHours} hours</b>, tested against ETH moves of <b className="tnum">{cur.goal.stressShocksPct.join(", ")}%</b>{path ? " and replayed price paths" : ""}.</p>
            <p className="mt-2">Trade only on <b>{NETS.filter((n) => n.actions.every((x) => cur.limits.allowedActions.includes(x))).map((n) => n.label).join(" and ") || "no network, so the agent can only report"}</b>. Sell at most <b className="tnum">{cur.limits.maxSellUnits} units</b> with slippage up to <b className="tnum">{(cur.limits.maxSlippageBps / 100).toFixed(2)}%</b>. Spend up to <b className="tnum">{cur.serviceBudget.perCallHbar} HBAR</b> per answer and <b className="tnum">{cur.serviceBudget.perSessionHbar} HBAR</b> per session on expertise.</p>
            {(cur.goal.trigger?.ethMovePct ?? 0) > 0 && <p className="mt-2">The agent only starts working once ETH has moved <b className="tnum">{cur.goal.trigger!.ethMovePct}%</b> from {cur.goal.trigger?.baselineEthPrice ? <b className="tnum">{Math.round(cur.goal.trigger.baselineEthPrice)} USDC</b> : "the price when you confirm"}. The cap above is a separate limit in units.</p>}
            <p className="mt-2">{onBreach === "notify" ? "If the cap is at risk the agent tells you and does not prepare trades." : "If the cap is at risk the agent prepares a plan, and trades wait for your approval."} A stress up to {up}% is a test case, not a forecast.</p>
          </div>
          <CardHead icon={ShieldCheck} title="The mandate in one paragraph" text="This is what the agent is allowed to do. Confirming it allows buying answers within the budget, never trading." />
          {badCount > 0 && <div className="px-3 pb-2"><Note icon={Gauge} title={`${badCount} field${badCount > 1 ? "s" : ""} to fix before confirming`} tone="amber">{Object.values(bad).join(" ")}</Note></div>}
          <div className="flex flex-wrap gap-2 px-3 pb-3">
            <Button icon={BadgeCheck} onClick={confirm} disabled={confirmed || badCount > 0}>{confirmed ? "Mandate confirmed" : "Confirm mandate"}</Button>
            {saved.approvedAt && <Button kind="ghost" icon={LogOut} onClick={endSession}>End session</Button>}
          </div>
        </Card>
      </div>

      <Card className="mt-4">
        <div className="panel m-1 p-3" role="radiogroup" aria-label={qStep === 0 ? "When the cap is at risk" : "What counts toward the cap"}>
          <div className="mb-2 flex items-center gap-2">
            <Chip tone="blue">{`Question ${qStep + 1} of 2`}</Chip>
            <p className="text-[14px] font-bold">{qStep === 0 ? "When the cap is at risk, what should the agent do?" : "What counts toward the cap?"}</p>
          </div>
          {qStep === 0 ? (
            <div className="grid gap-2 md:grid-cols-2">
              <Choice picked={onBreach === "plan"} onPick={() => edit((x) => { x.goal.onBreach = "plan"; })} icon={ListChecks} title="Prepare a plan for me to approve" text="The agent sizes the trades. Nothing moves until you approve." />
              <Choice picked={onBreach === "notify"} onPick={() => edit((x) => { x.goal.onBreach = "notify"; })} icon={Bell} title="Only tell me" text="The agent reports the risk and the plan it would make, with no trade button." />
            </div>
          ) : (
            <div className="grid gap-2 md:grid-cols-2">
              <Choice picked={scope === "all"} onPick={() => edit((x) => { x.goal.scope = "all"; x.goal.places = undefined; })} icon={Layers} title="Every place the wallet found USDC" text="Hedera balance, Unichain wallet, and the USDC inside the Uniswap position." />
              <Choice picked={scope === "hedera"} onPick={() => edit((x) => { x.goal.scope = "hedera"; x.goal.places = undefined; })} icon={Wallet} title="The Hedera balance only" text="The Uniswap position is left out, so ETH moves cannot push the total up." />
            </div>
          )}
          <div className="mt-2 flex gap-2">
            {qStep === 1 && <Button kind="ghost" onClick={() => setQStep(0)}>Back</Button>}
            {qStep === 0 && <Button kind="ghost" onClick={() => setQStep(1)}>Next question</Button>}
          </div>
        </div>
        <CardHead icon={ShieldCheck} title="Two questions that change the mandate" text="Your answers are part of the mandate the agent must follow. Each one shows up in the paragraph above." />
      </Card>

      <div className="mt-4 grid gap-4 lg:grid-cols-2 2xl:grid-cols-3">
        <Card>
          <div className="panel m-1">
            <NumField icon={Target} label="Exposure cap" help="Highest USDC allowed at any point" unit="units" error={bad.maxUnits} value={cur.goal.maxUnits} onChange={(v) => edit((x) => { x.goal.maxUnits = v; })} explain="The most USDC you want to hold across the places counted, after an ETH move. 1 USDC is 1 unit." />
            <NumField icon={TrendingUp} label="Wake-up trigger" help="ETH move from the price at confirmation. 0 checks on every run" unit="%" step={0.5} error={bad.ethMovePct} value={cur.goal.trigger?.ethMovePct ?? 0} onChange={(v) => edit((x) => { x.goal.trigger = { ethMovePct: v }; })} explain="A trigger decides when the agent looks again. It is not the cap. With 5%, the agent waits until ETH is 5% above or below the price recorded when you confirmed. Prices can move past it before any trade." />
            <NumField icon={Clock} label="Horizon" help="How far ahead to test" unit="hours" error={bad.horizonHours} value={cur.goal.horizonHours} onChange={(v) => edit((x) => { x.goal.horizonHours = v; })} />
            <div className="flex items-center gap-3 px-3 py-2.5">
              <Route size={16} className="text-ink-3" aria-hidden />
              <span className="flex-1"><span className="block text-[13.5px] font-semibold">Replay price paths</span><span className="block text-[12.5px] text-ink-2">Require sellers that test the path, not only the end price</span></span>
              <button role="switch" aria-checked={path} aria-label="Replay price paths" onClick={() => edit((x) => { x.goal.requiredScenarios = path ? ["fixed_shock"] : ["fixed_shock", "path_replay"]; })}
                className={`relative h-6 w-11 rounded-full transition-colors ${path ? "bg-blue" : "bg-line"}`}><span className={`absolute top-0.5 size-5 rounded-full bg-white shadow transition-[left] ${path ? "left-[22px]" : "left-0.5"}`} /></button>
            </div>
          </div>
          <CardHead icon={Target} title="Goal and position" text="Measured in token units on both chains, 1 USDC equals 1 unit." />
        </Card>

        <Card>
          <div className="panel m-1">
            <NumField icon={Coins} label="Most it may sell" help="Total across both chains" unit="units" error={bad.maxSellUnits} value={cur.limits.maxSellUnits} onChange={(v) => edit((x) => { x.limits.maxSellUnits = v; })} />
            <NumField icon={Gauge} label="Slippage limit" help="Worst price impact per swap" unit="bps" error={bad.maxSlippageBps} value={cur.limits.maxSlippageBps} onChange={(v) => edit((x) => { x.limits.maxSlippageBps = v; })} explain="How much worse than the quoted price a swap may fill. 100 bps is 1%. Every swap carries a minimum output from this limit, so it fails instead of filling worse." />
            <NumField icon={Route} label="Size tolerance" help="Differences this small do not justify paying" unit="units" error={bad.sizeToleranceUnits} value={cur.limits.sizeToleranceUnits} onChange={(v) => edit((x) => { x.limits.sizeToleranceUnits = v; })} explain="If two possible answers only change a trade by this many units or less, the agent does not pay to find out. After the Uniswap step, the Hedera trade may also differ from the approved size by this much, no more." />
          </div>
          <CardHead icon={ShieldCheck} title="Limits on funds" text="Allowed actions are Uniswap remove liquidity and swap, and SaucerSwap swap." />
        </Card>

        <Card>
          <div className="panel m-1">
            <NumField icon={Store} label="Per answer" help="Most one seller can charge" unit="HBAR" step={0.1} error={bad.perCallHbar} value={cur.serviceBudget.perCallHbar} onChange={(v) => edit((x) => { x.serviceBudget.perCallHbar = v; })} explain="Expert answers are paid per call, like a stress test that projects your USDC under ETH moves. The fee only moves after the answer passes its proof checks." />
            <NumField icon={Coins} label="Per session" help="Set 0 to turn buying off" unit="HBAR" step={0.1} error={bad.perSessionHbar} value={cur.serviceBudget.perSessionHbar} onChange={(v) => edit((x) => { x.serviceBudget.perSessionHbar = v; })} />
          </div>
          <CardHead icon={Store} title="Budget for expertise" text="Paid over x402 on Hedera, and only after the seller's proof checks pass. It never adds to the trading limit." />
          <div className="mt-auto flex gap-2 px-3 pb-3">
            <Button kind="ghost" onClick={() => setM({ ...DEFAULT_MANDATE, revision: saved.revision + 1 })}>Reset to defaults</Button>
            {confirmed && <ButtonLink href="/app/agent" icon={Sparkles}>Run the agent</ButtonLink>}
          </div>
        </Card>

        <Card>
          <div className="panel m-1">
            <Row icon={Wallet} label="Paid by" value={!feeOwner ? "Teraan's testnet buyer account" : fee.status?.accountId ? `Your fee account ${fee.status.accountId}` : "Your wallet, once funded"} />
            <Row icon={HandCoins} label="Fee account balance" value={fee.status ? `${fee.status.balanceHbar.toFixed(3)} HBAR` : feeOwner ? "Not opened yet" : "Connect a wallet"} />
            {fee.lastTx && <Row icon={BadgeCheck} label="Last transaction" value={<a className="font-semibold text-blue-ink underline" target="_blank" rel="noreferrer" href={`https://hashscan.io/testnet/transaction/${fee.lastTx.startsWith("0x") ? fee.lastTx : fee.lastTx.replace("@", "-").replace(/\.(\d+)$/, "-$1")}`}>{short(fee.lastTx, 5)}</a>} />}
          </div>
          <CardHead icon={HandCoins} title="Pay for answers from your wallet" text={<>Sign once to open a fee account for this mandate, then send it the session budget from your wallet. Unspent HBAR comes back to you whenever you ask.<Explain term="Why a fee account">x402 on Hedera needs a native Hedera transfer signed by the payer, and MetaMask cannot sign that format. So your wallet funds a fee account tied to your signature and this mandate, and the app signs each x402 payment from it, only within your budget.</Explain></>} />
          {fee.err && <p className="px-3 text-[12.5px] font-semibold text-red">{fee.err}</p>}
          <div className="mt-auto flex flex-wrap gap-2 px-3 pb-3">
            {!feeOwner ? <span className="text-[12.5px] text-ink-2">Connect a wallet in the sidebar to pay with your own HBAR.</span>
              : !fee.auth ? <Button icon={Signature} onClick={fee.authorize} disabled={!!fee.busy}>{fee.busy ?? "Sign to open the fee account"}</Button>
              : <>
                <Button icon={HandCoins} onClick={() => fee.fund(cur.serviceBudget.perSessionHbar)} disabled={!!fee.busy || cur.serviceBudget.perSessionHbar <= 0}>{fee.busy === "Waiting for your wallet" ? fee.busy : `Fund ${cur.serviceBudget.perSessionHbar} HBAR`}</Button>
                <Button kind="ghost" icon={Undo2} onClick={fee.refund} disabled={!!fee.busy || !fee.status?.balanceHbar}>{fee.busy === "Returning unspent HBAR" ? fee.busy : "Return unspent HBAR"}</Button>
              </>}
          </div>
        </Card>
      </div>

      <Card className="mt-4">
        <div className="m-1 grid gap-2 lg:grid-cols-3">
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
          </div>
          <div className="panel">
            <div className="flex items-center gap-3 border-b border-line-soft px-3 py-2.5">
              <Wallet size={16} className="text-ink-3" aria-hidden />
              <label htmlFor="acct" className="flex-1"><span className="block text-[13.5px] font-semibold">Account the agent works on</span><span className="block text-[12.5px] text-ink-2">{opts.length ? "Same address on Hedera and Unichain" : "Connect a wallet to pick your own"}</span></label>
              <select id="acct" value={acc?.uniWallet ?? ""} disabled={!opts.length}
                onChange={(e) => edit((x) => { const a = opts.find((y) => y.address === e.target.value); x.limits.accounts = a ? { hederaEvm: a.address, uniWallet: a.address, tokenId: a.positions[0]?.tokenId } : undefined; })}
                className="h-[34px] max-w-[150px] rounded-[10px] border border-line bg-card px-2 text-[13px] font-semibold">
                <option value="">{opts.length ? "Connected wallet" : "Teraan testnet accounts"}</option>
                {opts.map((a) => <option key={a.address} value={a.address}>{short(a.address, 4)}</option>)}
              </select>
            </div>
            <div className="flex items-center gap-3 px-3 py-2.5">
              <BrandMark id="uniswap" size={22} />
              <label htmlFor="pos" className="flex-1"><span className="block text-[13.5px] font-semibold">Uniswap position</span><span className="block text-[12.5px] text-ink-2">USDC/WETH 0.3% on Unichain</span></label>
              <select id="pos" value={acc?.tokenId ?? ""} disabled={!acc?.uniWallet}
                onChange={(e) => edit((x) => { x.limits.accounts = { ...x.limits.accounts, tokenId: e.target.value || undefined }; })}
                className="h-[34px] max-w-[150px] rounded-[10px] border border-line bg-card px-2 text-[13px] font-semibold">
                {!acc?.uniWallet && <option value="">Automatic</option>}
                {(opts.find((a) => a.address === acc?.uniWallet)?.positions ?? []).map((p) => <option key={p.tokenId} value={p.tokenId}>#{p.tokenId}</option>)}
              </select>
            </div>
          </div>
        </div>
        <CardHead icon={ShieldCheck} title="Accounts, networks, and assets" text="What counts toward the cap, where the agent may trade, and on which account. Every plan is checked against these before anything is signed." />
      </Card>

      <details className="card mt-4 p-2">
        <summary className="flex cursor-pointer list-none items-center gap-3 px-3 py-2.5"><span className="grid size-8 place-items-center rounded-lg bg-blue-soft text-blue"><Settings2 size={17} aria-hidden /></span><span className="flex-1"><span className="block text-[16px] font-bold">Advanced settings</span><span className="block text-[13.5px] text-ink-2">Quote age, decision deadline, and the contracts the agent may touch.</span></span><Chip>Show</Chip></summary>
        <div className="mt-2 grid gap-4 lg:grid-cols-2">
          <div className="panel m-1">
            <NumField icon={Timer} label="Quote age limit" help="Older quotes are refreshed before sizing, and block a trade" unit="sec" step={30} error={bad.quoteMaxAgeSec} value={cur.limits.quoteMaxAgeSec} onChange={(v) => edit((x) => { x.limits.quoteMaxAgeSec = v; })} explain="A quote is a price for a given size at a given moment. Old quotes can be wrong, so the agent re-reads prices when half this time has passed, and refuses to trade on older ones." />
            <NumField icon={Clock} label="Decision deadline" help="Answers that cannot arrive and be checked in time are not bought" unit="sec" step={10} error={bad.decisionDeadlineSec} value={cur.limits.decisionDeadlineSec ?? 180} onChange={(v) => edit((x) => { x.limits.decisionDeadlineSec = v; })} />
          </div>
          <div className="panel m-1">
            <Row icon={FileCode2} label="Uniswap position manager" value={short(UNICHAIN_SEPOLIA.positionManager, 4)} />
            <Row icon={FileCode2} label="Uniswap swap router" value={short("0xd1AAE39293221B77B0C71fBD6dCb7Ea29Bb5B166", 4)} />
            <Row icon={FileCode2} label="SaucerSwap router" value={short(HEDERA_TESTNET.saucerswapV2.swapRouter.evm, 4)} />
            <Row icon={FileCode2} label="Morpho Blue, loan repayment only" value={short("0xcd36b06f92fbe259f94280ceb29d73350649ec9e", 4)} />
            <Row icon={FileCode2} label="Tokens" value="USDC, WETH, HBAR" />
          </div>
        </div>
      </details>
    </>
  );
}
