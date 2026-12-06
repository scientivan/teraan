"use client";
// Market: every listing resolved live from ENS, as a table with a detail panel beside it.
// Picking a row swaps the panel; search, filters and the selection stay in place.
import { useEffect, useState } from "react";
import { Activity, BadgeCheck, Bot, ChevronDown, FileLock2, Fingerprint, Globe, RefreshCw, Search, ShieldCheck, Store, Tag, Timer, UserCheck } from "lucide-react";
import type { ResolvedListing } from "@/lib/ens/read";
import { LISTING_LABELS } from "@/lib/agent/market-labels";
import { Button, ButtonLink, Chip, Note, short } from "@/components/ui";
import { BrandMark, brandIcon } from "@/components/brand";

const SERVICE: Record<string, string> = { stress_test: "Stress test", exit_plan: "Exit plan", lp_range: "LP range", debt_repay: "Debt repayment" };
const ORDER = ["stress_test", "exit_plan", "lp_range", "debt_repay"];
// One solid avatar colour per service, so a row's kind reads at a glance.
const AVATAR: Record<string, string> = { stress_test: "#8b5cf6", exit_plan: "#e8913a", lp_range: "#22a99a", debt_repay: "#3e6bf7" };

const ACTORS = [
  { icon: Store, who: "Seller", text: "Writes price, model, method hash, and endpoint under its own ENS name." },
  { icon: ShieldCheck, who: "Verifier", text: "Signs the status and proof of each version with a separate key." },
  { icon: Bot, who: "Buyer agent", text: "Picks the cheapest verified offer that answers its question, pays over x402." },
  { icon: UserCheck, who: "Wallet owner", text: "Sets the mandate and signs every trade. Answers are paid only from the HBAR budget in the mandate." },
];

const label = (l: ResolvedListing) => l.name.replace(".teraan.eth", "");
const initials = (l: ResolvedListing) => label(l).replace(/[^a-z]/g, "").slice(0, 2).toUpperCase() || "TE";
const chainIcon = (c: string) => brandIcon(/hedera/i.test(c) ? "hedera" : /unichain/i.test(c) ? "unichain" : "ethereum");
const assetIcon = (a: string) => brandIcon(/usdc/i.test(a) ? "usdc" : /hbar/i.test(a) ? "hbar" : "ethereum");
const isVerified = (l: ResolvedListing) => l.status === "active" && l.proofValid;

function Avatar({ l, size = 34 }: { l: ResolvedListing; size?: number }) {
  return <span className="grid shrink-0 place-items-center rounded-full font-bold text-white shadow-[inset_0_1px_#ffffff50]" style={{ width: size, height: size, fontSize: size * 0.36, background: AVATAR[l.service] ?? "#6b7280" }} aria-hidden>{initials(l)}</span>;
}
function Status({ l }: { l: ResolvedListing }) {
  return isVerified(l) ? <Chip tone="green">Verified</Chip> : <Chip tone="red">{l.status === "active" ? "Unverified" : l.status || "No status"}</Chip>;
}
function Kpi({ icon: Icon, label: name, value, sub, tone }: { icon: typeof Store; label: string; value: string; sub: string; tone?: "green" | "blue" }) {
  const t = tone === "green" ? "bg-green/30 text-green-ink" : tone === "blue" ? "bg-blue/35 text-blue-ink" : "bg-white/10 text-ink-2";
  return (
    <div className="glass-tile flex items-center gap-4 py-4">
      <span className={`grid size-11 shrink-0 place-items-center rounded-[13px] ${t}`}><Icon size={19} aria-hidden /></span>
      <div className="min-w-0">
        <p className="text-[13px] text-ink-3">{name}</p>
        <p className="text-[28px] font-semibold leading-tight tracking-[-0.02em] tnum">{value}</p>
        <p className="text-[12.5px] text-ink-3">{sub}</p>
      </div>
    </div>
  );
}

function Detail({ l }: { l: ResolvedListing }) {
  const selfService = !LISTING_LABELS.includes(label(l));
  return (
    <aside aria-label={`Offer ${l.name}`} className="glass-tile flex flex-col items-center text-center" key={l.name}>
      <div className="detail-swap flex w-full flex-col items-center">
        <Avatar l={l} size={72} />
        <h2 className="mt-3 text-[21px] font-semibold tracking-[-0.01em] wrap-anywhere">{l.name}</h2>
        <p className="mt-0.5 text-[13.5px] text-ink-3">{SERVICE[l.service] ?? l.service} · version {l.version || "unknown"}</p>
        <div className="mt-2 flex gap-1.5"><Status l={l} />{selfService && <Chip tone="blue">Self-service</Chip>}</div>

        <div className="mt-4 grid w-full grid-cols-3 gap-2">
          <a href={`https://sepolia.app.ens.domains/${l.name}`} target="_blank" rel="noreferrer" className="action-tile action-tile-primary"><BrandMark id="ens" size={20} />ENS</a>
          <a href={l.payTo ? `https://hashscan.io/testnet/account/${l.payTo}` : undefined} target="_blank" rel="noreferrer" className="action-tile"><BrandMark id="hedera" size={20} />Payee</a>
          <a href={l.endpoint} target="_blank" rel="noreferrer" className="action-tile"><BrandMark id="x402" size={20} />Endpoint</a>
        </div>

        <div className="panel mt-3 w-full px-3 py-1 text-left">
          {[
            [brandIcon("hbar"), "Price", l.price || "Unavailable"],
            [Timer, "Answer time", l.etaSec ? `about ${l.etaSec}s` : "Unavailable"],
            [brandIcon("gemini"), "Model", l.model.split(",").join(", ") || "Unavailable"],
            [Fingerprint, "Method hash", short(l.methodHash, 5) || "Unavailable"],
            [brandIcon("hedera"), "Paid to", l.payTo || "Unavailable"],
          ].map(([Icon, k, v]) => {
            const I = Icon as typeof Tag;
            return <div key={k as string} className="flex items-center gap-2.5 py-2 text-[13.5px]"><I size={15} className="shrink-0 text-ink-3" aria-hidden /><span className="text-ink-3">{k as string}</span><span className="ml-auto text-right font-semibold wrap-anywhere tnum">{v as string}</span></div>;
          })}
        </div>

        <div className="mt-3 w-full text-left">
          <p className="mb-1.5 px-1 text-[13px] font-semibold text-ink-2">What it covers</p>
          <div className="flex flex-wrap gap-1.5">
            {l.coverage.scenarios.map((s) => <Chip key={s} icon={Activity}>{s.replaceAll("_", " ")}</Chip>)}{l.coverage.chains.map((c) => <Chip key={c} icon={chainIcon(c)}>{c}</Chip>)}{l.coverage.assets.map((a) => <Chip key={a} icon={assetIcon(a)}>{a}</Chip>)}
          </div>
        </div>
        <p className="mt-3 w-full rounded-[14px] bg-black/15 px-3 py-2.5 text-left text-[13px] leading-relaxed text-ink-2">
          {isVerified(l) ? "The verifier's signature matches these records, so a buyer agent may pay this seller after its proof checks pass." : "No valid verifier signature over these records. Buyer agents skip this offer."}
        </p>
      </div>
    </aside>
  );
}

export default function Market() {
  const [data, setData] = useState<{ resolvedAt: string; listings: ResolvedListing[] } | null>(null);
  const [revision, setRevision] = useState(0);
  const [service, setService] = useState("all");
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState<string>();
  const [resolved, setResolved] = useState<{ revision: number; error?: string }>();
  const loading = resolved?.revision !== revision;
  const err = loading ? undefined : resolved?.error;

  useEffect(() => {
    const abort = new AbortController();
    fetch("/api/market", { signal: abort.signal })
      .then(async (r) => { if (!r.ok) throw new Error(await r.text()); return r.json() as Promise<{ resolvedAt: string; listings: ResolvedListing[] }>; })
      .then((d) => { if (!abort.signal.aborted) { setData(d); setResolved({ revision }); } })
      .catch((e: unknown) => { if (!abort.signal.aborted) setResolved({ revision, error: String(e).slice(0, 160) }); });
    return () => abort.abort();
  }, [revision]);

  const listings = data?.listings ?? [];
  const term = query.trim().toLowerCase();
  const rows = listings.filter((l) => (service === "all" || l.service === service) && [l.name, l.model, SERVICE[l.service] ?? ""].some((v) => v.toLowerCase().includes(term)));
  const selected = rows.find((l) => l.name === picked) ?? rows[0];
  const verified = listings.filter(isVerified).length;
  const selfService = listings.filter((l) => !LISTING_LABELS.includes(label(l))).length;
  const payees = new Set(listings.map((l) => l.payTo).filter(Boolean)).size;

  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi icon={brandIcon("ens")} label="Listings on ENS" value={data ? String(listings.length) : "…"} sub={data ? `read ${new Date(data.resolvedAt).toLocaleTimeString()}` : "reading Sepolia"} />
        <Kpi icon={BadgeCheck} label="Verified" value={data ? String(verified) : "…"} sub="proof matches records" tone="green" />
        <Kpi icon={Tag} label="Self-service" value={data ? String(selfService) : "…"} sub="published from /app/sell" tone="blue" />
        <Kpi icon={brandIcon("hedera")} label="Payout accounts" value={data ? String(payees) : "…"} sub="on Hedera testnet" />
      </div>
      {err && <div className="mt-3"><Note icon={Globe} title="ENS could not be read" tone="amber">{err}</Note></div>}

      <div className="mt-3 grid items-start gap-3 lg:grid-cols-[minmax(0,1fr)_340px]">
        <section aria-label="Offers" className="glass-tile p-3">
          <div className="flex flex-wrap items-center gap-2">
            <label className="market-search grow">
              <Search size={16} className="shrink-0 text-ink-3" aria-hidden />
              <span className="sr-only">Search offers</span>
              <input type="search" placeholder="Find a seller or model" value={query} onChange={(e) => setQuery(e.currentTarget.value)} />
            </label>
            <div className="segmented" role="group" aria-label="Filter by service">
              {[["all", "All"], ...ORDER.map((id) => [id, SERVICE[id]])].map(([id, name]) => (
                <button key={id} type="button" aria-pressed={service === id} onClick={() => setService(id)}>{name}</button>
              ))}
            </div>
          </div>

          <div className="mt-3 overflow-x-auto" aria-busy={loading}>
            <table className="data-table">
              <thead><tr><th>Name</th><th>Service</th><th>Status</th><th>Model</th><th className="text-right">Price</th></tr></thead>
              <tbody>
                {rows.map((l) => (
                  <tr key={l.name} aria-selected={selected?.name === l.name} onClick={() => setPicked(l.name)}>
                    <td>
                      <button type="button" className="flex items-center gap-3 text-left" onClick={() => setPicked(l.name)} aria-label={`Show ${l.name}`}>
                        <Avatar l={l} />
                        <span className="min-w-0"><span className="block font-semibold text-ink">{label(l)}</span><span className="block text-[12.5px] text-ink-3">.teraan.eth</span></span>
                      </button>
                    </td>
                    <td>{SERVICE[l.service] ?? l.service}</td>
                    <td><Status l={l} /></td>
                    <td className="max-w-[200px]"><span className="flex items-center gap-2 truncate"><BrandMark id="gemini" size={16} />{l.model.split(",")[0]}</span></td>
                    <td className="text-right font-semibold text-ink tnum"><span className="inline-flex items-center gap-1.5"><BrandMark id="hbar" size={15} />{l.price || "…"}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!rows.length && <p className="px-3 py-8 text-center text-[13.5px] text-ink-3" role="status">{loading ? "Resolving offers on Sepolia…" : data ? "No offer matches this search." : "Offers are unavailable."}</p>}
          </div>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 px-1">
            <Button kind="ghost" icon={RefreshCw} onClick={() => setRevision((v) => v + 1)} disabled={loading}>{loading ? "Resolving" : "Resolve again"}</Button>
            <ButtonLink href="/app/sell" icon={Tag}>Sell an answer</ButtonLink>
          </div>
        </section>
        {selected ? <Detail l={selected} /> : <aside className="glass-tile text-[13.5px] text-ink-3">Pick an offer to see its records.</aside>}
      </div>

      <details className="glass-tile role-disclosure mt-3">
        <summary><span>Who does what in this market</span><ChevronDown size={16} aria-hidden /></summary>
        <div className="mt-3 grid gap-2 lg:grid-cols-2">
          {ACTORS.map((a) => <Note key={a.who} icon={a.icon} title={a.who}>{a.text}</Note>)}
          <Note icon={brandIcon("ens")} title="Verifier permissions">ENSv2 separates seller and verifier permissions for listing records.</Note>
          <Note icon={FileLock2} title="Sealed methods">Sellers publish a hash. The harness proves it ran the sealed method.</Note>
          <Note icon={brandIcon("phala")} title="Intel TDX proof">The seller gate, sealed methods, and settlement run in a Phala TDX machine. The buyer verifies the hardware quote.</Note>
        </div>
      </details>
    </>
  );
}
