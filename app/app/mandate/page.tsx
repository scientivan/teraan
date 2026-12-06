"use client";
import { useState } from "react";
import { BadgeCheck, Bell, Clock, Coins, Gauge, Layers, ListChecks, LogOut, Route, ShieldCheck, Sparkles, Store, Target, Wand2, Wallet } from "lucide-react";
import type { Mandate } from "@/lib/agent/types";
import { DEFAULT_MANDATE } from "@/lib/agent/defaults";
import { DEMO_PRESETS } from "@/lib/agent/presets";
import { useMandate } from "@/lib/ui/store";
import { Button, ButtonLink, Card, CardHead, Chip, Note, PageHead } from "@/components/ui";

// Fields that are missing, out of range, or contradict each other. Confirm stays off until none are left.
function problems(m: Mandate): Record<string, string> {
  const p: Record<string, string> = {};
  if (!(m.goal.maxUnits > 0)) p.maxUnits = "The cap must be above 0 units.";
  if (!(m.goal.horizonHours > 0)) p.horizonHours = "The horizon must be at least 1 hour.";
  if ((m.goal.onBreach ?? "plan") === "plan" && !(m.limits.maxSellUnits > 0)) p.maxSellUnits = "To prepare a plan the agent must be allowed to sell something. Set above 0, or choose notify only.";
  if (!(m.limits.maxSlippageBps > 0) || m.limits.maxSlippageBps > 1000) p.maxSlippageBps = "Slippage must be between 1 and 1000 bps.";
  if (m.limits.sizeToleranceUnits < 0) p.sizeToleranceUnits = "Tolerance cannot be negative.";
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

function NumField({ label, value, onChange, unit, icon: Icon, step = 1, help, error }: { label: string; value: number; onChange: (v: number) => void; unit: string; icon: typeof Gauge; step?: number; help: string; error?: string }) {
  const id = label.replace(/\W+/g, "-").toLowerCase();
  return (
    <div className="flex items-center gap-3 border-b border-line-soft px-3 py-2.5 last:border-0">
      <Icon size={16} className="shrink-0 text-ink-3" aria-hidden />
      <label htmlFor={id} className="flex-1"><span className="block text-[13.5px] font-semibold text-ink">{label}</span><span className={`block text-[12.5px] ${error ? "font-semibold text-red" : "text-ink-2"}`}>{error ?? help}</span></label>
      <div className={`flex h-[38px] items-center overflow-hidden rounded-[10px] border bg-card focus-within:border-blue ${error ? "border-red" : "border-line"}`}>
        <input id={id} type="number" step={step} value={value} aria-invalid={!!error} onChange={(e) => onChange(Number(e.target.value))} className="h-full w-24 bg-transparent px-3 text-right text-[14px] font-semibold tnum outline-none" />
        <span className="border-l border-line-soft px-2.5 text-[12.5px] font-semibold text-ink-3">{unit}</span>
      </div>
    </div>
  );
}

export default function MandatePage() {
  const [saved, setSaved] = useMandate();
  const [m, setM] = useState<Mandate | null>(null);
  const cur = m ?? saved;
  const edit = (f: (x: Mandate) => void) => { const x = structuredClone(cur); f(x); x.approvedAt = undefined; setM(x); };
  const [text, setText] = useState("Keep my stablecoins under 250 units for the next day even if ETH jumps 20%. Sell at most 150 units, and spend at most 1.5 HBAR on advice.");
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
  const confirm = () => { const x = { ...structuredClone(cur), revision: (saved.approvedAt && m === null) ? cur.revision : Math.max(cur.revision, saved.revision + 1), approvedAt: new Date().toISOString() }; setSaved(x); setM(null); };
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

  return (
    <>
      <PageHead title="Mandate" text="Tell the agent what to protect, what it may do with funds, and how much it may spend on expert answers."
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
            <p>Keep USDC {scope === "hedera" ? "in the Hedera balance" : "across the Hedera balance and the Uniswap position"} at or below <b className="tnum">{cur.goal.maxUnits} units</b> for <b className="tnum">{cur.goal.horizonHours} hours</b>, tested against ETH moves of <b className="tnum">{cur.goal.stressShocksPct.join(", ")}%</b>{path ? " and replayed price paths" : ""}.</p>
            <p className="mt-2">Sell at most <b className="tnum">{cur.limits.maxSellUnits} units</b> with slippage up to <b className="tnum">{(cur.limits.maxSlippageBps / 100).toFixed(2)}%</b>. Spend up to <b className="tnum">{cur.serviceBudget.perCallHbar} HBAR</b> per answer and <b className="tnum">{cur.serviceBudget.perSessionHbar} HBAR</b> per session on expertise.</p>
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
              <Choice picked={scope === "all"} onPick={() => edit((x) => { x.goal.scope = "all"; })} icon={Layers} title="Every place the wallet found USDC" text="Hedera balance, Unichain wallet, and the USDC inside the Uniswap position." />
              <Choice picked={scope === "hedera"} onPick={() => edit((x) => { x.goal.scope = "hedera"; })} icon={Wallet} title="The Hedera balance only" text="The Uniswap position is left out, so ETH moves cannot push the total up." />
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
            <NumField icon={Target} label="Exposure cap" help="Highest USDC allowed at any point" unit="units" error={bad.maxUnits} value={cur.goal.maxUnits} onChange={(v) => edit((x) => { x.goal.maxUnits = v; })} />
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
            <NumField icon={Gauge} label="Slippage limit" help="Worst price impact per swap" unit="bps" error={bad.maxSlippageBps} value={cur.limits.maxSlippageBps} onChange={(v) => edit((x) => { x.limits.maxSlippageBps = v; })} />
            <NumField icon={Route} label="Size tolerance" help="Differences this small do not justify paying" unit="units" error={bad.sizeToleranceUnits} value={cur.limits.sizeToleranceUnits} onChange={(v) => edit((x) => { x.limits.sizeToleranceUnits = v; })} />
          </div>
          <CardHead icon={ShieldCheck} title="Limits on funds" text="Allowed actions are Uniswap remove liquidity and swap, and SaucerSwap swap." />
        </Card>

        <Card>
          <div className="panel m-1">
            <NumField icon={Store} label="Per answer" help="Most one seller can charge" unit="HBAR" step={0.1} error={bad.perCallHbar} value={cur.serviceBudget.perCallHbar} onChange={(v) => edit((x) => { x.serviceBudget.perCallHbar = v; })} />
            <NumField icon={Coins} label="Per session" help="Set 0 to turn buying off" unit="HBAR" step={0.1} error={bad.perSessionHbar} value={cur.serviceBudget.perSessionHbar} onChange={(v) => edit((x) => { x.serviceBudget.perSessionHbar = v; })} />
          </div>
          <CardHead icon={Store} title="Budget for expertise" text="Paid over x402 on Hedera, and only after the seller's proof checks pass. It never adds to the trading limit." />
          <div className="mt-auto flex gap-2 px-3 pb-3">
            <Button kind="ghost" onClick={() => setM({ ...DEFAULT_MANDATE, revision: saved.revision + 1 })}>Reset to demo values</Button>
            {confirmed && <ButtonLink href="/app/agent" icon={Sparkles}>Run the agent</ButtonLink>}
          </div>
        </Card>
      </div>
    </>
  );
}
