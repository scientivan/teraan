"use client";
import { useEffect, useState } from "react";
import { BadgeCheck, Cpu, FileLock2, Fingerprint, Globe, KeyRound, Lock, RefreshCw, Timer, Wallet } from "lucide-react";
import type { ResolvedListing } from "@/lib/ens/read";
import { Button, Card, CardHead, Chip, ExtLink, Note, PageHead, Row, short } from "@/components/ui";

const SERVICE: Record<string, string> = { stress_test: "Stress test", exit_plan: "Exit plan", lp_range: "LP range", debt_repay: "Debt repayment" };
const PREVIEW = ["lprange.teraan.eth", "repay.teraan.eth"];

export default function Market() {
  const [data, setData] = useState<{ resolvedAt: string; listings: ResolvedListing[] } | null>(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const load = async () => {
    setLoading(true); setErr(null);
    try { const r = await fetch("/api/market"); if (!r.ok) throw new Error(await r.text()); setData(await r.json()); }
    catch (e) { setErr(String(e).slice(0, 160)); } finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  return (
    <>
      <PageHead title="Market" text="Every offer below is read from ENS on Sepolia when this page loads. Nothing here is hard coded."
        right={<div className="flex items-center gap-2">{data && <Chip icon={Globe}>Resolved {new Date(data.resolvedAt).toLocaleTimeString()}</Chip>}<Button kind="ghost" icon={RefreshCw} onClick={load} disabled={loading}>{loading ? "Resolving" : "Resolve again"}</Button></div>} />
      {err && <div className="mb-4"><Note icon={Globe} title="ENS could not be read" tone="amber">{err}</Note></div>}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {(data?.listings ?? Array.from({ length: 5 }, () => null)).map((l, i) => (
          <Card key={l?.name ?? i}>
            {l ? (
              <>
                <div className="panel m-1">
                  <div className="flex items-center gap-2 border-b border-line-soft px-3 py-2.5">
                    <span className="text-[15px] font-bold">{l.name}</span>
                    <span className="ml-auto flex gap-1.5">
                      {PREVIEW.includes(l.name) && <Chip>Preview</Chip>}
                      {l.status === "active" && l.proofValid ? <Chip tone="blue" icon={BadgeCheck} title="Verifier signature over these records is valid">Verified</Chip> : <Chip tone="red">{l.status}</Chip>}
                    </span>
                  </div>
                  <Row icon={Timer} label="Price and time" value={`${l.price}, about ${l.etaSec}s`} />
                  <Row icon={Cpu} label="Model promised" value={l.model} />
                  <Row icon={Fingerprint} label="Method hash" value={<span title={l.methodHash}>{short(l.methodHash, 5)}</span>} />
                  <Row icon={Wallet} label="Paid to" value={<ExtLink href={`https://hashscan.io/testnet/account/${l.payTo}`}>{l.payTo}</ExtLink>} />
                  <div className="flex flex-wrap gap-1.5 px-3 py-2.5">{l.coverage.scenarios.map((s) => <Chip key={s} tone="plain">{s.replace("_", " ")}</Chip>)}{l.coverage.chains.map((c) => <Chip key={c}>{c}</Chip>)}</div>
                </div>
                <CardHead title={`${SERVICE[l.service] ?? l.service}, version ${l.version}`} text={<ExtLink href={`https://sepolia.app.ens.domains/${l.name}`}>Open the ENS records</ExtLink>} />
              </>
            ) : <div className="h-64 animate-pulse rounded-xl bg-paper" />}
          </Card>
        ))}

        <Card>
          <div className="flex flex-1 flex-col gap-2 p-1">
            <Note icon={KeyRound} title="Two keys, two jobs">Sellers write price, model, and method hash. Only the verifier key can write the status and the proof. ENSv2 enforces this per record key.</Note>
            <Note icon={FileLock2} title="Sealed methods">Sellers publish a hash, never the code. The harness proves it ran the code with that hash.</Note>
            <Note icon={Lock} title="Runs inside Intel TDX">The seller gate, the sealed methods, and the payment settlement run in a Phala TDX machine. Every answer carries a hardware quote the agent checks.</Note>
          </div>
          <CardHead title="How an offer earns trust" text="The agent picks the cheapest offer that is verified, covers the question, and fits the budget." />
        </Card>
      </div>
    </>
  );
}
