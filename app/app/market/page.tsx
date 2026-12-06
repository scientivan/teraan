"use client";
// Market: every listing resolved live from ENS, as a grid of offer cards. The page fits the
// viewport; only the grid scrolls. View opens the full records in a glass dialog.
import { useState } from "react";
import { AVATAR, Avatar, Detail, ORDER, QUESTION, SERVICE, SERVICE_BRAND, isVerified, label, priceOf } from "@/components/listing";
import { ArrowUpDown, Bot, FileLock2, Globe, Info, RefreshCw, Search, ShieldCheck, Store, Timer, UserCheck } from "lucide-react";
import { catalogDescription, catalogTitle, useMarket } from "@/lib/ui/market";
import type { CatalogListing as ResolvedListing } from "@/lib/ens/read";
import { LISTING_LABELS } from "@/lib/agent/market-labels";
import { Note, short } from "@/components/ui";
import { DetailSheet } from "@/components/detail-sheet";
import { BrandMark, brandIcon } from "@/components/brand";

const ACTORS = [
  { icon: Store, who: "Seller", text: "Writes price, model, method hash, and endpoint under its own ENS name." },
  { icon: ShieldCheck, who: "Verifier", text: "Signs the status and proof of each version with a separate key." },
  { icon: Bot, who: "Buyer Agent", text: "Picks the cheapest verified offer that answers its question, pays over x402." },
  { icon: UserCheck, who: "Wallet Owner", text: "Sets the mandate and signs every trade. Answers are paid only from the HBAR budget in the mandate." },
];

// A real slice of the listing, drawn as the card's picture: what it answers and what it covers.
function OfferArt({ l }: { l: ResolvedListing }) {
  const rows = [...l.coverage.scenarios, ...l.coverage.chains].map((x) => x.replace(/[_-]/g, " ")).slice(0, 3);
  return (
    <div className="offer-art" style={{ background: AVATAR[l.service] ?? "#6b7280" }}>
      <div className="offer-art-inner">
        <div className="flex items-start justify-between gap-2">
          <span className="line-clamp-2 text-[13px] font-bold leading-snug">{QUESTION[l.service] ?? SERVICE[l.service] ?? l.service}</span>
          <span className={`offer-badge ${isVerified(l) ? "" : "offer-badge-off"}`}>{isVerified(l) ? "VERIFIED" : "UNVERIFIED"}</span>
        </div>
        <ul className="mt-1.5 space-y-1">
          {rows.map((r, i) => (
            <li key={r + i} className="flex items-center gap-2 text-[12px] font-semibold capitalize text-ink-2">
              <span className="shrink-0">{r}</span>
              <span className="offer-bar" style={{ opacity: 1 - i * 0.25 }} aria-hidden />
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function OfferCard({ l, onView }: { l: ResolvedListing; onView: () => void }) {
  const description = catalogDescription(l);
  const seller = l.seller ? short(l.seller, 4) : "Teraan";
  return (
    <article className="offer-card">
      <OfferArt l={l} />
      <div className="flex items-center gap-2">
        <span className="offer-chip"><BrandMark id={SERVICE_BRAND[l.service] ?? "ens"} size={14} />{SERVICE[l.service] ?? l.service}</span>
        {!LISTING_LABELS.includes(label(l)) && <span className="offer-chip">Self-service</span>}
      </div>
      <h3 className="line-clamp-2 text-[17px] font-semibold leading-snug tracking-tight wrap-anywhere">{catalogTitle(l)}</h3>
      <p className="line-clamp-2 min-h-[2.6em] text-[13.5px] leading-snug text-ink-2 wrap-anywhere">{description || "No description on ENS yet."}</p>
      <div className="flex items-center gap-2 text-[12.5px] font-semibold text-ink-2">
        <span className="inline-flex items-center gap-1"><Timer size={13} aria-hidden />{l.etaSec ? `${l.etaSec}s` : "n/a"}</span>
        <span className="h-3 w-px bg-white/20" aria-hidden />
        <span className="inline-flex min-w-0 items-center gap-1"><BrandMark id="gemini" size={13} /><span className="truncate">{l.model.split(",")[0]}</span></span>
        <span className="h-3 w-px bg-white/20" aria-hidden />
        <span>v{l.version || "?"}</span>
      </div>
      <div className="flex items-center gap-2 text-[13px] font-semibold">
        <Avatar l={l} size={24} /><span className="truncate">{l.name}</span><span className="ml-auto shrink-0 text-[12px] text-ink-3">by {seller}</span>
      </div>
      <div className="offer-foot">
        <span className="text-[12.5px] text-ink-3">Per answer <b className="ml-1 inline-flex items-center gap-1 text-[17px] text-ink"><BrandMark id="hbar" size={15} />{l.price || "n/a"}</b></span>
        <button type="button" onClick={onView} className="offer-view" aria-label={`View ${l.name}`}>View</button>
      </div>
    </article>
  );
}

export default function Market() {
  const { data, loading, error: err, retry } = useMarket();
  const [service, setService] = useState("all");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<"price" | "eta" | "name">("price");
  const [open, setOpen] = useState<string>();
  const [about, setAbout] = useState(false);

  const listings = data?.listings ?? [];
  const term = query.trim().toLowerCase();
  const rows = listings
    .filter((l) => (service === "all" || l.service === service) && [l.name, l.model, catalogTitle(l), catalogDescription(l), SERVICE[l.service] ?? ""].some((v) => v.toLowerCase().includes(term)))
    .sort((a, b) => sort === "price" ? priceOf(a) - priceOf(b) : sort === "eta" ? (a.etaSec || 999) - (b.etaSec || 999) : catalogTitle(a).localeCompare(catalogTitle(b)));
  const viewing = listings.find((l) => l.name === open);
  const verified = listings.filter(isVerified).length;

  return (
    <div className="market-page">
      <header className="glass-tile market-head">
        <span className="grid size-11 shrink-0 place-items-center rounded-[14px] bg-white/10"><Store size={21} aria-hidden /></span>
        <div className="min-w-0 flex-1">
          <h1 className="text-[24px] font-semibold leading-tight tracking-tight">Market</h1>
          <p className="truncate text-[13.5px] text-ink-2">Expert answers listed on ENS. The verifier checks each one before an agent may pay for it.</p>
        </div>
        <span className="market-stat"><BrandMark id="ens" size={16} />{data ? `${listings.length} listings, ${verified} verified` : "Reading Sepolia"}</span>
        <button type="button" className="header-icon" aria-label="Who does what in this market" title="Who does what" onClick={() => setAbout(true)}><Info size={18} aria-hidden /></button>
        <button type="button" className="header-icon" aria-label="Read ENS again" title="Read ENS again" onClick={retry} disabled={loading}><RefreshCw size={17} className={loading ? "animate-spin" : ""} aria-hidden /></button>
      </header>

      <section aria-label="Offers" className="glass-tile market-board">
        <div className="market-toolbar">
          <div className="segmented" role="group" aria-label="Filter by category">
            {[["all", "All"], ...ORDER.map((id) => [id, SERVICE[id]])].map(([id, name]) => (
              <button key={id} type="button" aria-pressed={service === id} onClick={() => setService(id)}>{name}</button>
            ))}
          </div>
          <label className="market-search">
            <Search size={17} className="shrink-0 text-ink-3" aria-hidden />
            <span className="sr-only">Search offers</span>
            <input type="search" placeholder="Search methods, models or ENS names" value={query} onChange={(e) => setQuery(e.currentTarget.value)} />
          </label>
          <label className="market-sort">
            <ArrowUpDown size={15} className="text-ink-3" aria-hidden />
            <span className="text-ink-3">Sort</span>
            <select value={sort} onChange={(e) => setSort(e.currentTarget.value as typeof sort)} aria-label="Sort offers">
              <option value="price">Lowest price</option>
              <option value="eta">Fastest answer</option>
              <option value="name">Name</option>
            </select>
          </label>
        </div>
        {err && <div className="px-1 pb-2"><Note icon={Globe} title="ENS Is Unavailable" tone="amber">{err}</Note></div>}
        <div className="market-grid" aria-busy={loading}>
          {rows.map((l) => <OfferCard key={l.name} l={l} onView={() => setOpen(l.name)} />)}
          {!rows.length && <p className="col-span-full px-3 py-10 text-center text-[14px] text-ink-3" role="status">{loading ? "Resolving offers on Sepolia…" : data ? "No offer matches this search." : "Offers are unavailable."}</p>}
        </div>
      </section>

      {viewing && (
        <DetailSheet title={catalogTitle(viewing)} subtitle={`${viewing.name}, ${SERVICE[viewing.service] ?? viewing.service}`} onClose={() => setOpen(undefined)} art={<Avatar l={viewing} size={56} />}>
          <Detail l={viewing} />
        </DetailSheet>
      )}
      {about && (
        <DetailSheet title="Who Does What in This Market" subtitle="Four parties, each with its own key and its own limits." onClose={() => setAbout(false)}>
          <div className="grid gap-2">
            {ACTORS.map((a) => <Note key={a.who} icon={a.icon} title={a.who}>{a.text}</Note>)}
            <Note icon={FileLock2} title="Sealed Methods">Sellers publish a hash. The harness proves it ran the sealed method.</Note>
            <Note icon={brandIcon("phala")} title="Intel TDX Proof">The seller gate, sealed methods, and settlement run in a Phala TDX machine. The buyer verifies the hardware quote.</Note>
          </div>
        </DetailSheet>
      )}
    </div>
  );
}
