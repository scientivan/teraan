"use client";
import { useState } from "react";
import { BadgeCheck, Clock, Coins, Gauge, Route, ShieldCheck, Sparkles, Store, Target, Wand2 } from "lucide-react";
import type { Mandate } from "@/lib/agent/types";
import { DEFAULT_MANDATE } from "@/lib/agent/defaults";
import { useMandate } from "@/lib/ui/store";
import { Button, ButtonLink, Card, CardHead, Chip, Note, PageHead } from "@/components/ui";

function NumField({ label, value, onChange, unit, icon: Icon, step = 1, help }: { label: string; value: number; onChange: (v: number) => void; unit: string; icon: typeof Gauge; step?: number; help: string }) {
  const id = label.replace(/\W+/g, "-").toLowerCase();
  return (
    <div className="flex items-center gap-3 border-b border-line-soft px-3 py-2.5 last:border-0">
      <Icon size={16} className="shrink-0 text-ink-3" aria-hidden />
      <label htmlFor={id} className="flex-1"><span className="block text-[13.5px] font-semibold text-ink">{label}</span><span className="block text-[12.5px] text-ink-2">{help}</span></label>
      <div className="flex h-[38px] items-center overflow-hidden rounded-[10px] border border-line bg-card focus-within:border-blue">
        <input id={id} type="number" step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className="h-full w-24 bg-transparent px-3 text-right text-[14px] font-semibold tnum outline-none" />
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
          <CardHead icon={Sparkles} title="Start from a sentence" text="The draft only changes fields the sentence mentions. Nothing is active until you confirm." />
        </Card>

        <Card>
          <div className="panel m-1 flex-1 p-4 text-[14px] leading-relaxed">
            <p>Keep USDC across the Hedera balance and the Uniswap position at or below <b className="tnum">{cur.goal.maxUnits} units</b> for <b className="tnum">{cur.goal.horizonHours} hours</b>, tested against ETH moves of <b className="tnum">{cur.goal.stressShocksPct.join(", ")}%</b>{path ? " and replayed price paths" : ""}.</p>
            <p className="mt-2">Sell at most <b className="tnum">{cur.limits.maxSellUnits} units</b> with slippage up to <b className="tnum">{(cur.limits.maxSlippageBps / 100).toFixed(2)}%</b>. Spend up to <b className="tnum">{cur.serviceBudget.perCallHbar} HBAR</b> per answer and <b className="tnum">{cur.serviceBudget.perSessionHbar} HBAR</b> per session on expertise.</p>
            <p className="mt-2">Trades wait for your approval. A stress up to {up}% is a test case, not a forecast.</p>
          </div>
          <CardHead icon={ShieldCheck} title="The mandate in one paragraph" text="This is what the agent is allowed to do. Confirming it allows buying answers within the budget, never trading." />
          <div className="px-3 pb-3"><Button icon={BadgeCheck} onClick={confirm} disabled={confirmed}>{confirmed ? "Mandate confirmed" : "Confirm mandate"}</Button></div>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2 2xl:grid-cols-3">
        <Card>
          <div className="panel m-1">
            <NumField icon={Target} label="Exposure cap" help="Highest USDC allowed at any point" unit="units" value={cur.goal.maxUnits} onChange={(v) => edit((x) => { x.goal.maxUnits = v; })} />
            <NumField icon={Clock} label="Horizon" help="How far ahead to test" unit="hours" value={cur.goal.horizonHours} onChange={(v) => edit((x) => { x.goal.horizonHours = v; })} />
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
            <NumField icon={Coins} label="Most it may sell" help="Total across both chains" unit="units" value={cur.limits.maxSellUnits} onChange={(v) => edit((x) => { x.limits.maxSellUnits = v; })} />
            <NumField icon={Gauge} label="Slippage limit" help="Worst price impact per swap" unit="bps" value={cur.limits.maxSlippageBps} onChange={(v) => edit((x) => { x.limits.maxSlippageBps = v; })} />
            <NumField icon={Route} label="Size tolerance" help="Differences this small do not justify paying" unit="units" value={cur.limits.sizeToleranceUnits} onChange={(v) => edit((x) => { x.limits.sizeToleranceUnits = v; })} />
          </div>
          <CardHead icon={ShieldCheck} title="Limits on funds" text="Allowed actions are Uniswap remove liquidity and swap, and SaucerSwap swap." />
        </Card>

        <Card>
          <div className="panel m-1">
            <NumField icon={Store} label="Per answer" help="Most one seller can charge" unit="HBAR" step={0.1} value={cur.serviceBudget.perCallHbar} onChange={(v) => edit((x) => { x.serviceBudget.perCallHbar = v; })} />
            <NumField icon={Coins} label="Per session" help="Set 0 to turn buying off" unit="HBAR" step={0.1} value={cur.serviceBudget.perSessionHbar} onChange={(v) => edit((x) => { x.serviceBudget.perSessionHbar = v; })} />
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
