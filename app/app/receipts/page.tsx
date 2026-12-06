"use client";
// Wallet Receipts, read from chain: every decision Teraan's agent wrote to its public HCS topic,
// grouped per decision, with the HashScan and Uniscan transactions it points to. The log holds no
// wallet address on purpose, so runs started in this browser are only marked, never the source.
import { LaterTag } from "@/components/later";
import { useEffect, useMemo, useState } from "react";
import { Ban, BadgeCheck, RefreshCw, ReceiptText, Waves } from "lucide-react";
import { useRuns } from "@/lib/ui/store";
import type { ChainDecision } from "@/lib/hedera/log-read";
import { ButtonLink, Chip, ExtLink, Note, PageHead, fmt } from "@/components/ui";
import { BrandMark, brandIcon } from "@/components/brand";

type Log = { topic: string; readAt: string; decisions: ChainDecision[] };
const KIND_LABEL: Record<ChainDecision["kind"], string> = { agent: "Agent run", repay: "Loan repayment", rerange: "LP range reset", direct: "Single purchase" };
const slug = (name: string) => name.replace(/\.teraan\.eth$/, "");

function useDecisionLog() {
  const [log, setLog] = useState<Log>();
  const [error, setError] = useState<string>();
  const [rev, setRev] = useState(0);
  useEffect(() => {
    const abort = new AbortController();
    fetch("/api/receipts", { signal: abort.signal })
      .then(async (r) => { if (!r.ok) throw new Error(); return r.json() as Promise<Log>; })
      .then((l) => { setLog(l); setError(undefined); })
      .catch(() => { if (!abort.signal.aborted) setError("The Hedera mirror node did not answer. Try reading the log again."); });
    return () => abort.abort();
  }, [rev]);
  return { log, error, loading: !log && !error, retry: () => { setError(undefined); setRev((v) => v + 1); } };
}

export default function Receipts() {
  const { log, error, loading, retry } = useDecisionLog();
  const [runs] = useRuns();
  const mine = useMemo(() => new Set(runs.map((r) => r.decision.id)), [runs]);
  const [selectedId, setSelectedId] = useState<string>();
  const [filter, setFilter] = useState<"all" | "mine" | "traded" | "refused">("all");
  const all = log?.decisions ?? [];
  const rows = all.filter((d) => filter === "all" || (filter === "mine" ? mine.has(d.id) : filter === "traded" ? d.steps.length > 0 : d.purchases.some((p) => !p.accepted)));
  const selected = rows.find((d) => d.id === selectedId) ?? rows[0];
  const fees = all.reduce((a, d) => a + d.feesHbar, 0);
  const bought = all.reduce((a, d) => a + d.purchases.filter((p) => p.accepted).length, 0);
  const refused = all.reduce((a, d) => a + d.purchases.filter((p) => !p.accepted).length, 0);
  const trades = all.reduce((a, d) => a + d.steps.length, 0);

  return (
    <div className="fit-page">
      <div className="mb-3 flex shrink-0 flex-wrap items-center justify-between gap-3">
        <PageHead icon={ReceiptText} title="Wallet Receipts" text="Every decision the agent wrote to its public log on Hedera, with the payments and trades it points to." />
        <button type="button" onClick={retry} className="inline-flex h-10 items-center gap-2 rounded-full bg-white/10 px-4 text-[13.5px] font-semibold hover:bg-white/15"><RefreshCw size={15} aria-hidden className={loading ? "animate-spin" : ""} />Read the log again</button>
      </div>
      <div className="grid shrink-0 gap-3 sm:grid-cols-3">
        {[
          { icon: brandIcon("hbar"), name: "Paid for Answers", value: `${fmt(fees, 1)} HBAR`, sub: `${all.length} decisions on the log`, t: "bg-white/10 text-ink-2" },
          { icon: BadgeCheck, name: "Answers Bought", value: String(bought), sub: `${refused} refused before payment`, t: "bg-green/30 text-green-ink" },
          { icon: Waves, name: "Trade Records", value: String(trades), sub: "Uniswap, SaucerSwap and Morpho", t: "bg-blue/35 text-blue-ink" },
        ].map(({ icon: Icon, name, value, sub, t }) => (
          <div key={name} className="glass-tile flex items-center gap-4 py-4">
            <span className={`grid size-11 shrink-0 place-items-center rounded-[13px] ${t}`}><Icon size={19} aria-hidden /></span>
            <div><p className="text-[13px] text-ink-3">{name}</p><p className="text-[28px] font-semibold leading-tight tracking-[-0.02em] tnum">{loading ? "…" : value}</p><p className="text-[12.5px] text-ink-3">{sub}</p></div>
          </div>
        ))}
      </div>

      <div className="mt-3 grid min-h-0 flex-1 items-stretch gap-3 lg:grid-cols-[minmax(0,1fr)_340px]">
        <section aria-label="Decisions" className="glass-tile flex min-h-0 flex-col p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="segmented" role="group" aria-label="Filter decisions">
              {([["all", "All"], ["mine", "Started here"], ["traded", "Traded"], ["refused", "Refused"]] as const).map(([id, name]) => <button key={id} type="button" aria-pressed={filter === id} onClick={() => setFilter(id)}>{name}</button>)}
            </div>
            <span className="flex items-center gap-1.5 px-2 text-[13px]"><BrandMark id="hedera" size={16} /><ExtLink href={`https://hashscan.io/testnet/topic/${log?.topic ?? "0.0.11750452"}`}>Topic {log?.topic ?? "0.0.11750452"} on HashScan</ExtLink></span>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            {["Export CSV", "Tax report", "Monthly summary"].map((x) => <span key={x} aria-disabled="true" className="later-pill">{x}</span>)}
            <LaterTag />
          </div>
          {error && <div className="mt-3"><Note icon={Ban} title="Log Unavailable" tone="amber">{error}</Note></div>}
          <div className="mt-3 min-h-0 flex-1 overflow-auto max-lg:max-h-[52vh]">
            <table className="data-table">
              <thead><tr><th>Decision</th><th>Type</th><th>Plan or result</th><th>Date</th><th className="text-right">Fees</th></tr></thead>
              <tbody>
                {rows.map((d) => (
                  <tr key={d.id} aria-selected={selected?.id === d.id} onClick={() => setSelectedId(d.id)}>
                    <td><button type="button" className="font-semibold text-ink" onClick={() => setSelectedId(d.id)}>{d.id.slice(0, 12)}</button>{mine.has(d.id) && <span className="ml-1.5 align-middle"><Chip tone="blue">here</Chip></span>}</td>
                    <td className="whitespace-nowrap">{KIND_LABEL[d.kind]}</td>
                    <td className="max-w-[240px] truncate">{d.plan?.label || d.steps[0]?.reason || (d.purchases[0] ? `${d.purchases[0].accepted ? "bought" : "refused"} ${slug(d.purchases[0].listing)}` : "")}</td>
                    <td className="whitespace-nowrap">{new Date(d.lastAt).toLocaleDateString(undefined, { day: "numeric", month: "short" })}</td>
                    <td className="text-right font-semibold text-ink tnum">{d.feesHbar} HBAR</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!loading && !error && !rows.length && (
              <div className="px-3 py-8 text-center text-[13.5px] text-ink-3">
                {filter === "mine" ? <>No decision on the log was started in this browser yet.<div className="mt-3"><ButtonLink href="/app/agent">Run the agent</ButtonLink></div></> : "No decision matches this filter."}
              </div>
            )}
            {loading && <p className="px-3 py-8 text-center text-[13.5px] text-ink-3">Reading the decision log from the Hedera mirror node…</p>}
          </div>
        </section>
        {selected && <ReceiptPaper d={selected} topic={log!.topic} mine={mine.has(selected.id)} />}
      </div>
    </div>
  );
}

// The chosen decision as a receipt: answers bought or refused, trades, and each log entry.
function ReceiptPaper({ d, topic, mine }: { d: ChainDecision; topic: string; mine: boolean }) {
  const seq = (n: number) => <a className="ml-auto font-semibold underline decoration-line" href={`https://hashscan.io/testnet/topic/${topic}/message/${n}`} target="_blank" rel="noreferrer">#{n}</a>;
  return (
    <aside aria-label={`Receipt ${d.id}`} className="glass-tile min-h-0 overflow-y-auto p-3" key={d.id}>
      <div className="receipt-paper detail-swap">
        <div className="flex items-center justify-between gap-2"><p className="text-[16px] font-bold">{KIND_LABEL[d.kind]}</p>{mine && <Chip tone="blue">started here</Chip>}</div>
        <p className="mt-1 break-all text-[12.5px] text-ink-3">{d.id}</p>
        {d.plan && <><p className="mt-3 text-xs font-semibold text-ink-3">Plan</p><p className="text-[16px] font-bold leading-snug">{d.plan.label}</p></>}
        {d.plan?.peak != null && <p className="mt-1 text-[12.5px] text-ink-2">Worst case <b className="tnum">{d.plan.peak}</b> USDC, after the plan <b className="tnum">{d.plan.residual}</b></p>}
        <p className="mt-1 text-[12.5px] text-ink-2">Logged <b>{new Date(d.lastAt).toLocaleString()}</b></p>
        <div className="mt-3 border-t border-line">
          {d.purchases.length === 0 && d.kind === "agent" && <p className="py-2.5 text-[13px] text-ink-2">Nothing bought, public data was enough.</p>}
          {d.purchases.map((p) => (
            <div key={p.seq} className="flex items-center gap-2 border-b border-line-soft py-2.5 text-[13.5px]">
              {p.accepted ? <BadgeCheck size={15} className="shrink-0 text-green-ink" aria-label="accepted" /> : <Ban size={15} className="shrink-0 text-red" aria-label="refused" />}
              <a href={`/app/market/${slug(p.listing)}`} className="min-w-0 truncate underline-offset-2 hover:underline">{p.listing}</a>
              {p.accepted && p.tx
                ? <a className="ml-auto shrink-0 font-semibold underline decoration-line" href={`https://hashscan.io/testnet/transaction/${p.tx}`} target="_blank" rel="noreferrer">{p.paidHbar != null ? `${p.paidHbar} HBAR` : "paid"}</a>
                : <span className="ml-auto shrink-0 text-[12.5px] text-red" title={p.reason}>no fee</span>}
              {seq(p.seq)}
            </div>
          ))}
          {d.steps.map((s) => (
            <div key={s.seq} className="flex flex-wrap items-center gap-2 border-b border-line-soft py-2.5 text-[13.5px]">
              <BrandMark id={s.txs.some((t) => t.chain === "unichain") ? "uniswap" : "saucerswap"} size={16} />
              <span className="min-w-0 truncate">{s.reason?.replaceAll(",", ", ").replaceAll(":", " ")}</span>
              <span className="ml-auto flex gap-2">{s.txs.map((t, i) => <a key={t.id} className="font-semibold underline decoration-line" href={t.url} target="_blank" rel="noreferrer">tx {i + 1}</a>)}</span>
              {seq(s.seq)}
            </div>
          ))}
          {d.plan && <div className="flex items-center gap-2 border-b border-line-soft py-2.5 text-[13.5px]"><BrandMark id="hedera" size={16} /><span>Plan logged</span>{seq(d.plan.seq)}</div>}
        </div>
        <div className="mt-auto flex items-center justify-between border-t-2 border-line pt-2.5 text-[16px] font-bold"><span>Fees paid</span><span className="tnum">{d.feesHbar} HBAR</span></div>
      </div>
    </aside>
  );
}
