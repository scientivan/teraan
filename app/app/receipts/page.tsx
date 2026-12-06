"use client";
import { useState } from "react";
import { Ban, BadgeCheck, ReceiptText, Waves } from "lucide-react";
import { useRuns } from "@/lib/ui/store";
import { ButtonLink, Card, CardHead, Chip, ExtLink, PageHead, fmt } from "@/components/ui";
import { BrandMark, brandIcon } from "@/components/brand";

const TOPIC = "0.0.11750452";

export default function Receipts() {
  const [runs, , ready] = useRuns();
  const [selectedId, setSelectedId] = useState<string>();
  const [filter, setFilter] = useState<"all" | "act" | "hold">("all");
  const rows = runs.filter(({ decision }) => filter === "all" || (filter === "act" ? decision.outcome !== "hold" : decision.outcome === "hold"));
  const selected = rows.find(({ decision }) => decision.id === selectedId) ?? rows[0];
  const fees = runs.reduce((a, r) => a + r.decision.feesPaidHbar, 0);
  const bought = runs.reduce((a, r) => a + r.decision.purchases.filter((p) => p.accepted).length, 0);
  const trades = runs.reduce((a, r) => a + (r.execution?.steps.length ?? 0), 0);

  const heading = <div className="mb-3"><PageHead icon={ReceiptText} title="Wallet Receipts" text="Past decisions, expert fees, and testnet trades, each with its Hedera record." /></div>;

  if (ready && runs.length === 0) return (
    <>
      {heading}
    <Card className="max-w-xl"><CardHead icon={ReceiptText} title="No Runs Yet" text="Run the agent once and its fees, refusals, and trades show up here. Receipts are saved in this browser only." /><div className="px-3 pb-3"><ButtonLink href="/app/agent">Open the agent</ButtonLink></div></Card>
    </>
  );
  return (
    <>
      {heading}
      <div className="grid gap-3 sm:grid-cols-3">
        {[
          { icon: brandIcon("hbar"), name: "Paid for Answers", value: `${fmt(fees, 1)} HBAR`, sub: `${runs.length} runs in this browser`, t: "bg-white/10 text-ink-2" },
          { icon: BadgeCheck, name: "Answers Bought", value: String(bought), sub: "each after 9 proof checks", t: "bg-green/30 text-green-ink" },
          { icon: Waves, name: "Trade Steps", value: String(trades), sub: "Uniswap and SaucerSwap", t: "bg-blue/35 text-blue-ink" },
        ].map(({ icon: Icon, name, value, sub, t }) => (
          <div key={name} className="glass-tile flex items-center gap-4 py-4">
            <span className={`grid size-11 shrink-0 place-items-center rounded-[13px] ${t}`}><Icon size={19} aria-hidden /></span>
            <div><p className="text-[13px] text-ink-3">{name}</p><p className="text-[28px] font-semibold leading-tight tracking-[-0.02em] tnum">{value}</p><p className="text-[12.5px] text-ink-3">{sub}</p></div>
          </div>
        ))}
      </div>

      <div className="mt-3 grid items-start gap-3 lg:grid-cols-[minmax(0,1fr)_330px]">
        <section aria-label="Runs" className="glass-tile p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="segmented" role="group" aria-label="Filter runs">
              {([["all", "All"], ["act", "Acted"], ["hold", "Held"]] as const).map(([id, name]) => <button key={id} type="button" aria-pressed={filter === id} onClick={() => setFilter(id)}>{name}</button>)}
            </div>
            <span className="flex items-center gap-1.5 px-2 text-[13px]"><BrandMark id="hedera" size={16} /><ExtLink href={`https://hashscan.io/testnet/topic/${TOPIC}`}>Public decision log on HCS</ExtLink></span>
          </div>
          <div className="mt-3 overflow-x-auto">
            <table className="data-table">
              <thead><tr><th>Decision</th><th>Plan</th><th>Saved</th><th>Outcome</th><th className="text-right">Fees</th></tr></thead>
              <tbody>
                {rows.map(({ decision: d, savedAt }) => (
                  <tr key={d.id} aria-selected={selected?.decision.id === d.id} onClick={() => setSelectedId(d.id)}>
                    <td><button type="button" className="font-semibold text-ink" onClick={() => setSelectedId(d.id)}>{d.id.slice(0, 8)}</button></td>
                    <td className="max-w-[260px] truncate">{d.planAfter.label}</td>
                    <td className="whitespace-nowrap">{new Date(savedAt).toLocaleDateString(undefined, { day: "numeric", month: "short" })}</td>
                    <td><Chip tone={d.outcome === "hold" ? "plain" : d.outcome === "notify" ? "amber" : "blue"}>{d.outcome}</Chip></td>
                    <td className="text-right font-semibold text-ink tnum">{d.feesPaidHbar} HBAR</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!rows.length && <p className="px-3 py-8 text-center text-[13.5px] text-ink-3">No run matches this filter.</p>}
          </div>
        </section>
        {selected && <ReceiptPaper run={selected} />}
      </div>
    </>
  );
}

// The chosen run as a paper receipt: answers bought, trades, public log entries, total fees.
function ReceiptPaper({ run }: { run: ReturnType<typeof useRuns>[0][number] }) {
  const { decision: d, execution: x, savedAt } = run;
  return (
    <aside aria-label={`Receipt ${d.id}`} className="glass-tile p-3" key={d.id}>
      <div className="receipt-paper detail-swap">
        <div className="flex items-center justify-between gap-2"><p className="text-[16px] font-bold">Run {d.id.slice(0, 8)}</p><span className="rounded-full bg-blue-soft px-2.5 py-1 text-[12px] font-semibold text-blue-ink">{d.outcome}</span></div>
        <p className="mt-3 text-xs font-semibold text-ink-3">Plan</p>
        <p className="text-[16px] font-bold leading-snug">{d.planAfter.label}</p>
        <p className="mt-1 text-[12.5px] text-ink-2">Saved <b>{new Date(savedAt).toLocaleString()}</b></p>
        <div className="mt-3 border-t border-line">
          {d.purchases.length === 0 && <p className="py-2.5 text-[13px] text-ink-2">Nothing bought, public data was enough.</p>}
          {d.purchases.map((p, i) => (
            <div key={i} className="flex items-center gap-2 border-b border-line-soft py-2.5 text-[13.5px]">
              {p.accepted ? <BadgeCheck size={15} className="shrink-0 text-green-ink" aria-hidden /> : <Ban size={15} className="shrink-0 text-red" aria-hidden />}
              <a href={`/app/market/${p.listing.replace(/\.teraan\.eth$/, "")}`} className="min-w-0 truncate underline-offset-2 hover:underline">{p.listing}</a>
              <span className="ml-auto font-semibold tnum">{p.accepted ? <a className="underline decoration-line" href={`https://hashscan.io/testnet/transaction/${p.settlementTx}`} target="_blank" rel="noreferrer">{p.priceHbar} HBAR</a> : "refused"}</span>
            </div>
          ))}
          {x?.steps.map((s) => (
            <div key={s.chain} className="flex items-center gap-2 border-b border-line-soft py-2.5 text-[13.5px]">
              <BrandMark id={s.chain === "unichain" ? "uniswap" : "saucerswap"} size={16} />
              <span>{s.chain === "unichain" ? "Uniswap" : "SaucerSwap"} {s.status}</span>
              <span className="ml-auto flex gap-2">{s.txs.map((t, i) => <a key={t.hash} className="font-semibold underline decoration-line" href={t.url} target="_blank" rel="noreferrer">tx {i + 1}</a>)}</span>
            </div>
          ))}
          {[...d.hcs, ...(x?.hcsSeq ? [{ kind: "swap", seq: x.hcsSeq }] : [])].map((h) => (
            <div key={h.seq} className="flex items-center gap-2 border-b border-line-soft py-2.5 text-[13.5px]">
              <BrandMark id="hedera" size={16} /><span>Log {h.kind.replace("_", " ")}</span>
              <a className="ml-auto font-semibold underline decoration-line" href={`https://hashscan.io/testnet/topic/${TOPIC}/message/${h.seq}`} target="_blank" rel="noreferrer">#{h.seq}</a>
            </div>
          ))}
        </div>
        <div className="mt-auto flex items-center justify-between border-t-2 border-line pt-2.5 text-[16px] font-bold"><span>Fees paid</span><span className="tnum">{d.feesPaidHbar} HBAR</span></div>
      </div>
    </aside>
  );
}

