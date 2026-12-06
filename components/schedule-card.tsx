"use client";
// Scheduled checks over the mandate horizon: start, stop, and see what each check found.
import { useCallback, useEffect, useState } from "react";
import { CalendarClock, Loader2, Play, Square } from "lucide-react";
import type { Mandate } from "@/lib/agent/types";
import { useWallet } from "@/lib/ui/wallet";
import { readFeeAuth } from "@/lib/ui/fee";
import { Button, Card, CardHead, Chip, Explain, Row } from "./ui";

type Run = { at: string; outcome: string; summary: string; feesHbar: number };
type Sched = { id: string; until: string; intervalMin: number; active: boolean; cancelled: boolean; nextAt: string | null; revision: number; paidBy: string; runs: Run[] };
const KEY = "teraan.schedules";
const mine = (): { id: string; token: string }[] => (typeof window === "undefined" ? [] : JSON.parse(localStorage.getItem(KEY) ?? "[]"));
const t = (iso: string) => new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

export function ScheduleCard({ mandate }: { mandate: Mandate }) {
  const [passcode, setPasscode] = useState("");
  const w = useWallet();
  const [list, setList] = useState<Sched[]>([]);
  const [every, setEvery] = useState(60);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const owner = w.discovery?.owner ?? null;
  const feeAuth = readFeeAuth(mandate.limits.accounts?.uniWallet ?? owner?.uniWallet ?? w.accounts[0], mandate.id);

  const load = useCallback(async () => {
    const ids = mine().map((x) => x.id);
    if (!ids.length) return setList([]);
    const j = await (await fetch("/api/scheduler", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "list", ids }) })).json();
    setList(j.schedules ?? []);
  }, []);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { load(); const i = setInterval(load, 60_000); return () => clearInterval(i); }, [load]);

  const start = async () => {
    setBusy(true); setErr(null);
    try {
      const r = await fetch("/api/scheduler", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "create", mandate, owner: owner ?? undefined, feeAuth, intervalMin: every, passcode }) });
      const j = await r.json(); if (!r.ok) throw new Error(j.error);
      localStorage.setItem(KEY, JSON.stringify([...mine(), { id: j.id, token: j.token }]));
      await new Promise((x) => setTimeout(x, 5000)); await load();
    } catch (e) { setErr(String((e as Error).message ?? e)); } finally { setBusy(false); }
  };
  const stop = async (id: string) => {
    const token = mine().find((x) => x.id === id)?.token;
    await fetch("/api/scheduler", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "cancel", id, token }) });
    await new Promise((x) => setTimeout(x, 5000)); await load();
  };
  const active = list.find((s) => s.active && s.revision === mandate.revision);
  const runs = (active ?? list[list.length - 1])?.runs ?? [];

  return (
    <Card>
      <div className="panel m-1">
        {active ? <>
          <Row icon={CalendarClock} label="Checking every" value={`${active.intervalMin} min until ${t(active.until)}, paid by ${active.paidBy}`} />
          <Row icon={CalendarClock} label="Next check" value={active.nextAt ? `about ${t(active.nextAt)}` : "none"} />
        </> : <Row icon={CalendarClock} label="Scheduled checks" value={`off, horizon ${mandate.goal.horizonHours} h`} />}
        {runs.slice(-4).reverse().map((r) => (
          <div key={r.at} className="flex items-start gap-3 border-t border-line-soft px-3 py-2">
            <Chip tone={r.outcome === "act" || r.outcome === "notify" ? "amber" : r.outcome === "error" ? "red" : "plain"}>{r.outcome}</Chip>
            <span className="flex-1 text-[12.5px] text-ink-2"><b className="text-ink">{t(r.at)}</b> {r.summary}{r.feesHbar ? ` Paid ${r.feesHbar} HBAR.` : ""}</span>
          </div>
        ))}
      </div>
      <CardHead icon={CalendarClock} title="Check automatically over the horizon" text={<>The agent runs on a schedule until the horizon ends, waits for your trigger, and buys answers only inside the budget. It never trades on its own. When a check finds the cap at risk, open this page and run it to get a fresh plan to approve.<Explain term="How the schedule runs">A cron job calls the app every 15 minutes and runs the checks that are due. Schedules are stored encrypted on a private Hedera topic. GitHub can delay scheduled jobs by several minutes.</Explain></>} />
      {err && <p className="px-3 text-[12.5px] font-semibold text-red">{err}</p>}
      <div className="flex flex-wrap items-center gap-2 px-3 pb-3">
        {active ? <Button kind="ghost" icon={Square} onClick={() => stop(active.id)}>Stop the schedule</Button> : <>
          <label htmlFor="every" className="sr-only">Check every</label>
          <select id="every" value={every} onChange={(e) => setEvery(Number(e.target.value))} className="h-[38px] rounded-[10px] border border-line bg-card px-2 text-[13.5px] font-semibold">
            {[15, 30, 60, 180].map((m) => <option key={m} value={m}>Every {m} min</option>)}
          </select>
          <Button icon={busy ? Loader2 : Play} onClick={start} disabled={busy || !mandate.approvedAt}>{busy ? "Starting" : "Start checking"}</Button>
          {!feeAuth && <><label htmlFor="sch-pass" className="sr-only">Operator passcode</label><input id="sch-pass" type="password" autoComplete="off" placeholder="Operator passcode" value={passcode} onChange={(e) => setPasscode(e.target.value)} className="h-[38px] w-36 rounded-[10px] border border-line bg-card px-3 text-[14px] font-semibold outline-none focus:border-blue" /></>}
          <span className="text-[12.5px] text-ink-2">{feeAuth ? "Paid from your fee account." : "Teraan's testnet accounts pay, so the operator passcode is needed. Open a fee account on the Mandate page to pay yourself."}</span>
        </>}
      </div>
    </Card>
  );
}
