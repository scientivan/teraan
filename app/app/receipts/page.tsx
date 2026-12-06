"use client";
import { useState } from "react";
import { DetailSheet } from "@/components/detail-sheet";
import { ArrowRight, Ban, BadgeCheck, Landmark, ReceiptText, ScrollText, Waves } from "lucide-react";
import { useRuns } from "@/lib/ui/store";
import { ButtonLink, Card, CardHead, Chip, ExtLink, PageHead } from "@/components/ui";

const TOPIC = "0.0.11750452";

export default function Receipts() {
  const [runs, , ready] = useRuns();
  const [selectedId, setSelectedId] = useState<string>();
  const selected = runs.find(({ decision }) => decision.id === selectedId);
  return (
    <>
      <PageHead title="Receipts" text="Fees for expertise and trades on each chain, kept apart. Saved in this browser only."
        right={<span className="flex items-center gap-3"><Chip tone="blue">Testnet execution</Chip><ExtLink href={`https://hashscan.io/testnet/topic/${TOPIC}`}>Public decision log on HCS</ExtLink></span>} />
      {ready && runs.length === 0 && (
        <Card className="max-w-xl"><CardHead icon={ReceiptText} title="No runs yet" text="Run the agent once and its fees, refusals, and trades show up here." /><div className="px-3 pb-3"><ButtonLink href="/app/agent">Open the agent</ButtonLink></div></Card>
      )}
      <div className="grid gap-3 lg:grid-cols-2">
        {runs.map(({ decision, execution, savedAt }) => (
          <article key={decision.id} className="glass-tile detail-tile">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <h2 className="text-[16px] font-semibold">{decision.planAfter.label}</h2>
                <p className="mt-1 text-xs text-ink-3">{new Date(savedAt).toLocaleString()}</p>
              </div>
              <Chip>{decision.outcome}</Chip>
            </div>
            <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-[13px] text-ink-2">
              <span>Fees <strong className="tnum">{decision.feesPaidHbar} HBAR</strong></span>
              <span>Purchases <strong className="tnum">{decision.purchases.length}</strong></span>
              <span>Trade steps <strong className="tnum">{execution?.steps.length ?? 0}</strong></span>
            </div>
            <button type="button" aria-haspopup="dialog" className="detail-trigger" onClick={() => setSelectedId(decision.id)}>
              View receipt <ArrowRight size={15} aria-hidden />
            </button>
          </article>
        ))}
      </div>
      {selected && <ReceiptDetails run={selected} onClose={() => setSelectedId(undefined)} />}
    </>
  );
}

function ReceiptDetails({ run, onClose }: { run: ReturnType<typeof useRuns>[0][number]; onClose: () => void }) {
  const { decision: d, execution: x } = run;

  return (
    <DetailSheet title={d.planAfter.label} subtitle={`Decision ${d.id} · ${d.feesPaidHbar} HBAR in service fees`} onClose={onClose}
      art={<div className="widget-art widget-art-proof" aria-hidden />}>
      <div className="grid gap-2">
        <div className="panel">
          <p className="border-b border-line-soft px-3 py-2 text-[13px] font-bold">Expertise bought</p>
          {d.purchases.length === 0 && <p className="px-3 py-2.5 text-[13px] text-ink-2">Nothing bought, public data was enough.</p>}
          {d.purchases.map((p, i) => (
            <div key={i} className="flex items-center gap-2.5 border-b border-line-soft px-3 py-2.5 last:border-0">
              {p.accepted ? <BadgeCheck size={15} className="text-blue" aria-hidden /> : <Ban size={15} className="text-red" aria-hidden />}
              <span className="min-w-0 text-[13px] font-semibold wrap-anywhere">{p.listing}</span>
              <span className="ml-auto text-[13px] tnum">{p.accepted ? <ExtLink href={`https://hashscan.io/testnet/transaction/${p.settlementTx}`}>{p.priceHbar} HBAR</ExtLink> : "no fee"}</span>
            </div>
          ))}
        </div>
        <div className="panel">
          <p className="border-b border-line-soft px-3 py-2 text-[13px] font-bold">Trades</p>
          {!x && <p className="px-3 py-2.5 text-[13px] text-ink-2">{d.outcome === "act" ? "Plan not approved." : "No trade in this plan."}</p>}
          {x?.steps.map((s) => (
            <div key={s.chain} className="flex items-center gap-2.5 border-b border-line-soft px-3 py-2.5 last:border-0">
              {s.chain === "unichain" ? <Waves size={15} className="text-blue" aria-hidden /> : <Landmark size={15} className="text-blue" aria-hidden />}
              <span className="text-[13px] font-semibold">{s.chain === "unichain" ? "Uniswap" : "SaucerSwap"}</span>
              <Chip tone={s.status === "done" ? "blue" : "plain"}>{s.status}</Chip>
              <span className="ml-auto flex gap-2 text-[13px]">{s.txs.map((t, i) => <ExtLink key={t.hash} href={t.url}>tx {i + 1}</ExtLink>)}</span>
            </div>
          ))}
        </div>
        <div className="panel">
          <p className="border-b border-line-soft px-3 py-2 text-[13px] font-bold">Public log entries</p>
          {[...d.hcs, ...(x?.hcsSeq ? [{ kind: "swap", seq: x.hcsSeq }] : [])].map((h) => (
            <div key={h.seq} className="flex items-center gap-2.5 border-b border-line-soft px-3 py-2.5 last:border-0">
              <ScrollText size={15} className="text-ink-3" aria-hidden />
              <span className="text-[13px]">{h.kind.replace("_", " ")}</span>
              <span className="ml-auto text-[13px]"><ExtLink href={`https://hashscan.io/testnet/topic/${TOPIC}/message/${h.seq}`}>#{h.seq}</ExtLink></span>
            </div>
          ))}
        </div>
      </div>
    </DetailSheet>
  );
}
