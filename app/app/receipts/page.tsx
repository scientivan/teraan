"use client";
import { ArrowLeftRight, Ban, BadgeCheck, Landmark, ReceiptText, ScrollText, Waves } from "lucide-react";
import { useRuns } from "@/lib/ui/store";
import { ButtonLink, Card, CardHead, Chip, ExtLink, PageHead } from "@/components/ui";

const TOPIC = "0.0.11750452";

export default function Receipts() {
  const [runs, , ready] = useRuns();
  return (
    <>
      <PageHead title="Receipts" text="Fees for expertise and trades on each chain, kept apart. Saved in this browser only."
        right={<span className="flex items-center gap-3"><Chip tone="blue">Testnet execution</Chip><ExtLink href={`https://hashscan.io/testnet/topic/${TOPIC}`}>Public decision log on HCS</ExtLink></span>} />
      {ready && runs.length === 0 && (
        <Card className="max-w-xl"><CardHead icon={ReceiptText} title="No runs yet" text="Run the agent once and its fees, refusals, and trades show up here." /><div className="px-3 pb-3"><ButtonLink href="/app/agent">Open the agent</ButtonLink></div></Card>
      )}
      <div className="flex flex-col gap-4">
        {runs.map(({ decision: d, execution: x, savedAt }) => (
          <Card key={d.id}>
            <div className="m-1 grid gap-2 lg:grid-cols-3">
              <div className="panel">
                <p className="border-b border-line-soft px-3 py-2 text-[13px] font-bold">Expertise bought</p>
                {d.purchases.length === 0 && <p className="px-3 py-2.5 text-[13px] text-ink-2">Nothing bought, public data was enough.</p>}
                {d.purchases.map((p, i) => (
                  <div key={i} className="flex items-center gap-2.5 border-b border-line-soft px-3 py-2.5 last:border-0">
                    {p.accepted ? <BadgeCheck size={15} className="text-blue" aria-hidden /> : <Ban size={15} className="text-red" aria-hidden />}
                    <span className="text-[13px] font-semibold">{p.listing}</span>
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
            <CardHead icon={ArrowLeftRight} title={`${d.planAfter.label}, fees ${d.feesPaidHbar} HBAR`} text={`Decision ${d.id}, ${new Date(savedAt).toLocaleString()}. Outcome ${d.outcome}.`} />
          </Card>
        ))}
      </div>
    </>
  );
}
