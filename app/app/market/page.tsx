"use client";
import { useEffect, useState } from "react";
import { ArrowRight, BadgeCheck, Bot, ChevronDown, Cpu, FileLock2, Fingerprint, Globe, KeyRound, Lock, RefreshCw, Search, ShieldCheck, Store, Timer, UserCheck, Wallet } from "lucide-react";
import { DetailSheet } from "@/components/detail-sheet";
import type { ResolvedListing } from "@/lib/ens/read";
import { Button, ButtonLink, Chip, ExtLink, Note, PageHead, Row, short } from "@/components/ui";

const SERVICE: Record<string, string> = { stress_test: "Stress test", exit_plan: "Exit plan", lp_range: "LP range", debt_repay: "Debt repayment" };
const ORDER = ["stress_test", "exit_plan", "lp_range", "debt_repay"];

// The four people or programs in the market, each with the one thing they do here.
const ACTORS = [
  { icon: Store, who: "Seller", text: "Writes price, model, method hash, and endpoint under its own ENS name." },
  { icon: ShieldCheck, who: "Verifier", text: "Signs the status and proof of each version with a separate key." },
  { icon: Bot, who: "Buyer agent", text: "Picks the cheapest verified offer that answers its question, pays over x402." },
  { icon: UserCheck, who: "Wallet owner", text: "Sets the mandate and signs every trade. Answers are paid only from the HBAR budget in the mandate." },
];

function isVerified(listing: ResolvedListing) {
  return listing.status === "active" && listing.proofValid;
}

function OfferStatus({ listing }: { listing: ResolvedListing }) {
  if (isVerified(listing)) return <Chip tone="blue" icon={BadgeCheck} title="Verifier signature over these records is valid">Verified</Chip>;
  return <Chip tone="red">{listing.status === "active" ? "Unverified" : listing.status}</Chip>;
}

function Offer({ listing, onOpen }: { listing: ResolvedListing; onOpen: () => void }) {
  return (
    <article className="glass-tile market-offer flex flex-col">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="text-[16px] font-semibold wrap-anywhere">{listing.name}</h3>
          <p className="mt-1 text-xs text-ink-3">{SERVICE[listing.service] ?? listing.service}</p>
        </div>
        <OfferStatus listing={listing} />
      </div>
      <p className="mt-4 text-[19px] font-semibold tnum">{listing.price || "—"}</p>
      <p className="mt-0.5 text-[13px] text-ink-2 wrap-anywhere">{listing.model.split(",")[0] || "Model unavailable"}</p>
      <button type="button" className="detail-trigger mt-2" aria-label={`View offer from ${listing.name}`} aria-haspopup="dialog" onClick={onOpen}>
        View offer <ArrowRight size={15} aria-hidden />
      </button>
    </article>
  );
}

function OfferDetails({ listing, onClose }: { listing: ResolvedListing; onClose: () => void }) {
  return (
    <DetailSheet title={listing.name} subtitle={SERVICE[listing.service] ?? listing.service} onClose={onClose}
      art={<div className="widget-art widget-art-proof" aria-hidden />}>
      <div className="mb-3 flex flex-wrap items-center gap-2"><OfferStatus listing={listing} /><Chip>Version {listing.version || "unknown"}</Chip></div>
      <div className="panel p-2">
        <Row icon={Timer} label="Price and time" value={`${listing.price || "Unavailable"}, about ${listing.etaSec}s`} />
        <Row icon={Cpu} label="Model promised" value={<span className="wrap-anywhere">{listing.model || "Unavailable"}</span>} />
        <Row icon={Fingerprint} label="Method hash" value={<span title={listing.methodHash}>{short(listing.methodHash, 5) || "Unavailable"}</span>} />
        <Row icon={Wallet} label="Paid to" value={listing.payTo
          ? <span className="wrap-anywhere"><ExtLink href={`https://hashscan.io/testnet/account/${listing.payTo}`}>{listing.payTo}</ExtLink></span>
          : "Unavailable"} />
      </div>
      <div className="mt-4 flex flex-wrap gap-1.5" aria-label="Offer coverage">
        {listing.coverage.scenarios.map((scenario) => <Chip key={scenario}>{scenario.replaceAll("_", " ")}</Chip>)}
        {listing.coverage.chains.map((chain) => <Chip key={chain}>{chain}</Chip>)}
        {listing.coverage.assets.map((asset) => <Chip key={asset}>{asset}</Chip>)}
      </div>
      <div className="mt-4 text-[13px]"><ExtLink href={`https://sepolia.app.ens.domains/${listing.name}`}>Open the ENS records</ExtLink></div>
    </DetailSheet>
  );
}

export default function Market() {
  const [data, setData] = useState<{ resolvedAt: string; listings: ResolvedListing[] } | null>(null);
  const [revision, setRevision] = useState(0);
  const [service, setService] = useState("all");
  const [query, setQuery] = useState("");
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [selected, setSelected] = useState<ResolvedListing>();
  const [resolved, setResolved] = useState<{ revision: number; error?: string }>();
  const loading = resolved?.revision !== revision;
  const err = loading ? undefined : resolved?.error;

  useEffect(() => {
    const abort = new AbortController();
    fetch("/api/market", { signal: abort.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error(await response.text());
        return response.json() as Promise<{ resolvedAt: string; listings: ResolvedListing[] }>;
      })
      .then((listings) => {
        if (abort.signal.aborted) return;
        setData(listings);
        setResolved({ revision });
      })
      .catch((reason: unknown) => {
        if (!abort.signal.aborted) setResolved({ revision, error: String(reason).slice(0, 160) });
      });
    return () => abort.abort();
  }, [revision]);
  const listings = data?.listings ?? [];
  const sellers = new Set(listings.map((listing) => listing.payTo).filter(Boolean)).size;
  const searchTerm = query.trim().toLowerCase();
  const matched = listings.filter((listing) =>
    (service === "all" || listing.service === service)
    && (!verifiedOnly || isVerified(listing))
    && [listing.name, listing.model, SERVICE[listing.service] ?? listing.service].some((value) => value.toLowerCase().includes(searchTerm)),
  );
  const verifiedCount = listings.filter(isVerified).length;

  return (
    <>
      <PageHead title="Market" text="Compare DeFi expertise published on ENS."
        right={
          <div className="flex flex-wrap items-center gap-2">
            <Button kind="ghost" icon={RefreshCw} onClick={() => setRevision((value) => value + 1)} disabled={loading}>{loading ? "Resolving" : "Resolve again"}</Button>
            <ButtonLink href="/app/sell" icon={Store}>Sell an answer</ButtonLink>
          </div>
        } />
      {err && <div className="mb-4"><Note icon={Globe} title="ENS could not be read" tone="amber">{err}</Note></div>}

      <section aria-label="Marketplace overview" className="glass-tile market-overview">
        <dl className="market-stats">
          <div><dt>ENS listings</dt><dd>{data ? listings.length : "—"}</dd></div>
          <div><dt>Verified offers</dt><dd>{data ? verifiedCount : "—"}</dd></div>
          <div><dt>Payout accounts</dt><dd>{data ? sellers : "—"}</dd></div>
        </dl>
        <p className="text-xs text-ink-3" role="status">{loading ? "Reading ENS on Sepolia…" : data ? `Resolved on Sepolia at ${new Date(data.resolvedAt).toLocaleTimeString()}` : "ENS on Sepolia"}</p>
      </section>

      <section aria-labelledby="offers-heading" className="mt-5">
        <header className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 id="offers-heading" className="text-[19px] font-semibold">Expert offers</h2>
          <button type="button" className="glass-switch" role="switch" aria-checked={verifiedOnly} onClick={() => setVerifiedOnly((current) => !current)}>
            <span>Verified only</span><span className="switch-track" aria-hidden />
          </button>
        </header>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="market-filters" role="group" aria-label="Filter offers by service">
            {[["all", "All services"], ...ORDER.map((id) => [id, SERVICE[id]])].map(([id, label]) => (
              <button key={id} type="button" aria-pressed={service === id} onClick={() => setService(id)}>{label}</button>
            ))}
          </div>
          <label className="market-search">
            <Search size={16} className="shrink-0 text-ink-3" aria-hidden />
            <span className="sr-only">Search offers</span>
            <input type="search" placeholder="Seller or model" value={query} onChange={(event) => setQuery(event.currentTarget.value)} />
          </label>
        </div>
        <div aria-busy={loading} className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {matched.map((listing) => <Offer key={listing.name} listing={listing} onOpen={() => setSelected(listing)} />)}
        </div>
        {!matched.length && <p className="panel p-4 text-[13px] text-ink-2" role="status">{loading ? "Resolving offers…" : data ? "No offers match these filters." : "Offers are unavailable."}</p>}
      </section>

      <details className="glass-tile role-disclosure mt-4">
        <summary>
          <span>Marketplace roles and verification</span><ChevronDown size={16} aria-hidden />
        </summary>
        <div className="mt-3 grid gap-2 lg:grid-cols-2">
          {ACTORS.map((actor) => <Note key={actor.who} icon={actor.icon} title={actor.who}>{actor.text}</Note>)}
          <Note icon={KeyRound} title="Verifier permissions">ENSv2 separates seller and verifier permissions for listing records.</Note>
          <Note icon={FileLock2} title="Sealed methods">Sellers publish a hash. The harness proves it ran the sealed method.</Note>
          <Note icon={Lock} title="Intel TDX proof">In Phala mode, the seller gate, sealed methods, and settlement run in a TDX environment. The buyer verifies the hardware quote.</Note>
        </div>
      </details>
      {selected && <OfferDetails listing={selected} onClose={() => setSelected(undefined)} />}
    </>
  );
}
