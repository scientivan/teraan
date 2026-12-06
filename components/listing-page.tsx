"use client";
// One listing as its own page: every record as ENS stores it, whether the verifier signed it,
// where its payments land, and who signed it. Buyers reach it from Market and receipts; the
// expert who owns it reaches it from Your Methods. Read live from Sepolia.
import { useEffect, useState } from "react";
import Link from "next/link";
import type { ChainDecision, ChainPurchase } from "@/lib/hedera/log-read";
import { ArrowLeft, Bot, ExternalLink, History, PenLine, RefreshCw, ShieldCheck, Star, UserCheck } from "lucide-react";
import { togglePreferredExpert, useMandate } from "@/lib/ui/store";
import { Avatar, Detail, SERVICE, Status } from "@/components/listing";
import { BrandMark } from "@/components/brand";
import { Button, ButtonLink, short } from "@/components/ui";
import { catalogDescription, catalogTitle, useMarket } from "@/lib/ui/market";
import { useWallet } from "@/lib/ui/wallet";

export function ListingPage({ name, mode }: { name: string; mode: "buyer" | "seller" }) {
  const raw = decodeURIComponent(name);
  const ens = raw.endsWith(".teraan.eth") ? raw : `${raw}.teraan.eth`;
  const wallet = useWallet();
  const { data, loading, error, retry } = useMarket();
  const l = data?.listings.find((x) => x.name === ens);
  const mine = !!l?.seller && wallet.accounts.some((a) => a.toLowerCase() === l.seller?.toLowerCase());

  return (
    <div className="fit-page gap-3">
      <Link href={mode === "seller" ? "/app/sell/listings" : "/app/market"} className="inline-flex w-fit shrink-0 items-center gap-1.5 rounded-full px-2 py-0.5 text-[13px] font-semibold text-ink-2 hover:bg-white/10 hover:text-ink"><ArrowLeft size={15} aria-hidden />{mode === "seller" ? "Your Methods" : "Market"}</Link>
      {!l ? (
        <section className="glass-tile flex items-center gap-3">
          <p className="flex-1 text-[14px] text-ink-2" role="status">{loading ? `Reading ${ens} from ENS…` : error ? error : `No listing named ${ens} on ENS.`}</p>
          {!loading && <Button kind="ghost" icon={RefreshCw} onClick={retry}>Read again</Button>}
        </section>
      ) : (
        <>
          <header className="glass-tile flex shrink-0 flex-wrap items-center gap-x-4 gap-y-2">
            <Avatar l={l} size={52} />
            <div className="min-w-0 flex-1">
              <h1 className="text-[22px] font-semibold leading-tight tracking-tight wrap-anywhere">{catalogTitle(l)}</h1>
              <p className="mt-0.5 flex flex-wrap items-center gap-2 text-[13px] text-ink-2"><BrandMark id="ens" size={14} />{l.name}<span aria-hidden>·</span>{SERVICE[l.service] ?? l.service}<span aria-hidden>·</span>version {l.version || "unknown"}</p>
              {catalogDescription(l) && <p className="mt-1 line-clamp-1 text-[13px] text-ink-3 wrap-anywhere">{catalogDescription(l)}</p>}
            </div>
            <Status l={l} />
            {mode === "seller" && mine
              ? <ButtonLink href={`/app/sell?name=${encodeURIComponent(catalogTitle(l))}`} icon={PenLine}>Publish a new version</ButtonLink>
              : <ChooseExpert name={l.name} service={l.service} />}
            {/* Where the money goes and who signed: facts a buyer checks before trusting the listing. */}
            <div className="flex w-full flex-wrap items-center gap-2 border-t border-line-soft pt-2.5">
              <span className="header-fact" title="Each answer is paid over x402 straight to this Hedera account, after the buyer's proof checks pass.">
                <BrandMark id="hedera" size={15} /><span className="text-ink-3">Payments land in</span>
                {l.payTo ? <a href={`https://hashscan.io/testnet/account/${l.payTo}`} target="_blank" rel="noreferrer" className="font-semibold tnum underline decoration-line underline-offset-2 hover:decoration-ink">{l.payTo}<ExternalLink size={12} className="ml-1 inline" aria-label="opens HashScan" /></a> : <b>not set</b>}
              </span>
              <span className="header-fact" title="The seller signed these ENS records with its wallet. A separate verifier key marked them active.">
                <UserCheck size={15} aria-hidden /><span className="text-ink-3">Signed by</span>
                {l.seller ? <Link href={`/app/market/seller/${l.seller}`} className="font-semibold underline decoration-line underline-offset-2 hover:decoration-ink">{short(l.seller, 4)}</Link> : <b>Teraan</b>}
                {mine && <span className="rounded-full bg-blue px-2 py-0.5 text-[11.5px] font-semibold text-white">your wallet</span>}
              </span>
              {mode === "seller" && !mine && <span className="header-fact text-amber"><UserCheck size={15} aria-hidden />Connect the wallet that published it to change it</span>}
              <span className="header-fact"><ShieldCheck size={15} aria-hidden /><span className="text-ink-3">Verifier</span><b>{l.proofValid ? "signature matches" : "no valid signature"}</b></span>
            </div>
          </header>
          <div className="grid min-h-0 flex-1 items-stretch gap-3 lg:grid-cols-[minmax(0,1fr)_360px]">
            <section className="glass-tile min-h-0 overflow-y-auto" aria-label="Records on ENS"><Detail l={l} compact /></section>
            <VersionHistory ens={l.name} current={l.version} />
          </div>
        </>
      )}
    </div>
  );
}

// Every version of this listing that buyers paid for or refused, read back from the public HCS
// log (each purchase entry records the listing and its version). ENS keeps only the live records.
function VersionHistory({ ens, current }: { ens: string; current: string }) {
  const [buys, setBuys] = useState<ChainPurchase[]>();
  const [topic, setTopic] = useState("0.0.11750452");
  useEffect(() => {
    const abort = new AbortController();
    fetch("/api/receipts", { signal: abort.signal })
      .then((r) => r.ok ? r.json() as Promise<{ topic: string; decisions: ChainDecision[] }> : Promise.reject())
      .then((log) => { setTopic(log.topic); setBuys(log.decisions.flatMap((d) => d.purchases).filter((p) => p.listing === ens)); })
      .catch(() => { if (!abort.signal.aborted) setBuys([]); });
    return () => abort.abort();
  }, [ens]);
  const versions = new Map<string, { ok: number; refused: number; first: string; last: string; lastSeq: number }>();
  for (const p of buys ?? []) {
    const v = versions.get(p.version ?? "?") ?? { ok: 0, refused: 0, first: p.at, last: p.at, lastSeq: p.seq };
    if (p.accepted) v.ok++; else v.refused++;
    if (p.at < v.first) v.first = p.at;
    if (p.at >= v.last) { v.last = p.at; v.lastSeq = p.seq; }
    versions.set(p.version ?? "?", v);
  }
  if (!versions.has(current)) versions.set(current, { ok: 0, refused: 0, first: "", last: "", lastSeq: 0 });
  const rows = [...versions].sort((a, b) => b[0].localeCompare(a[0], undefined, { numeric: true }));
  const day = (t: string) => new Date(t).toLocaleDateString(undefined, { day: "numeric", month: "short" });
  return (
    <section className="glass-tile flex min-h-0 flex-col gap-2" aria-label="Versions buyers used">
      <h2 className="flex items-center gap-2 text-[16px] font-semibold"><History size={18} aria-hidden />Versions Buyers Used</h2>
      <p className="text-[13px] text-ink-2">Newest first, read from the public decision log on Hedera. Each purchase records the version it bought.</p>
      <ol className="version-list min-h-0 flex-1 overflow-y-auto">
        {!buys && <li className="px-2.5 py-2 text-[13px] text-ink-3">Reading the log…</li>}
        {buys && rows.map(([v, x]) => (
          <li key={v} className="version-item" data-live={v === current || undefined}>
            <span className="version-dot" aria-hidden />
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-2 text-[14px] font-semibold"><span className="tnum">v{v}</span>{v === current && <span className="rounded-full bg-blue px-2 py-0.5 text-[11.5px] font-semibold text-white">live on ENS</span>}</p>
              <p className="text-[12.5px] text-ink-2">{x.ok + x.refused ? `${x.ok} paid${x.refused ? `, ${x.refused} refused` : ""} · ${day(x.first)}${x.first.slice(0, 10) !== x.last.slice(0, 10) ? ` to ${day(x.last)}` : ""}` : "Not bought yet"}</p>
            </div>
            {x.lastSeq > 0 && <a className="shrink-0 text-[12.5px] font-semibold underline decoration-line" href={`https://hashscan.io/testnet/topic/${topic}/message/${x.lastSeq}`} target="_blank" rel="noreferrer" aria-label={`Latest log entry for version ${v}`}>#{x.lastSeq}</a>}
          </li>
        ))}
      </ol>
    </section>
  );
}

// Stress tests and exit plans have competing sellers, so the owner can pin the ones it trusts.
// The other services have one listing each; for those the button just opens the agent's goal.
const COMPETING = ["stress_test", "exit_plan"];
const GOAL_OF: Record<string, string> = { lp_range: "lp", debt_repay: "repay" };
function ChooseExpert({ name, service }: { name: string; service: string }) {
  const [mandate] = useMandate();
  const chosen = mandate.serviceBudget.preferred?.includes(name) ?? false;
  if (!COMPETING.includes(service)) return <ButtonLink href={`/app/agent?goal=${GOAL_OF[service] ?? "exposure"}`} icon={Bot}>Run my agent with it</ButtonLink>;
  return (
    <div className="flex flex-col items-end gap-1">
      <Button kind={chosen ? "ghost" : "primary"} icon={Star} onClick={() => togglePreferredExpert(name)}>{chosen ? "Remove from my favored experts" : "Add to my favored experts"}</Button>
      <span className="text-[12px] text-ink-3">{chosen ? <>Your agent pays only your favored experts for this service. <Link href="/app/agent?goal=exposure" className="font-semibold text-ink-2 underline">Confirm the mandate again</Link></> : "Your agent still buys only when the answer could change its plan."}</span>
    </div>
  );
}
