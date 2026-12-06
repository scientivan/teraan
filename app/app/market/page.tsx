"use client";
// Market: every listing resolved live from ENS, as a grid of offer cards. The page fits the
// viewport; only the grid scrolls. View opens the full records in a glass dialog.
import { Select } from "@/components/select";
import { useState } from "react";
import Link from "next/link";
import { Avatar, Detail, LATER_CATEGORIES, OfferCard, ORDER, SERVICE, isVerified, priceOf } from "@/components/listing";
import { ArrowRight, ArrowUpDown, Bot, FileLock2, Globe, Info, RefreshCw, Search, ShieldCheck, Store, UserCheck } from "lucide-react";
import { catalogDescription, catalogTitle, useMarket } from "@/lib/ui/market";
import { useMandate } from "@/lib/ui/store";
import { Note } from "@/components/ui";
import { DetailSheet } from "@/components/detail-sheet";
import { BrandMark, brandIcon } from "@/components/brand";

const ACTORS = [
  { icon: Store, who: "Seller", text: "Writes price, model, method hash, and endpoint under its own ENS name." },
  { icon: ShieldCheck, who: "Verifier", text: "Signs the status and proof of each version with a separate key." },
  { icon: Bot, who: "Buyer Agent", text: "Picks the cheapest verified offer that answers its question, pays over x402." },
  { icon: UserCheck, who: "Wallet Owner", text: "Sets the mandate and signs every trade. Answers are paid only from the HBAR budget in the mandate." },
];

export default function Market() {
  const { data, loading, error: err, retry } = useMarket();
  const [service, setService] = useState("all");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<"price" | "eta" | "name">("price");
  const [open, setOpen] = useState<string>();
  const [about, setAbout] = useState(false);
  const [mandate] = useMandate();
  const chosenNames = mandate.serviceBudget.preferred ?? [];

  const listings = data?.listings ?? [];
  const term = query.trim().toLowerCase();
  const rows = listings
    .filter((l) => (service === "all" || l.service === service || (service === "chosen" && chosenNames.includes(l.name))) && [l.name, l.model, catalogTitle(l), catalogDescription(l), SERVICE[l.service] ?? ""].some((v) => v.toLowerCase().includes(term)))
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
            {[["all", "All"], ...ORDER.map((id) => [id, SERVICE[id]]), ["chosen", `Favored${chosenNames.length ? ` (${chosenNames.length})` : ""}`]].map(([id, name]) => (
              <button key={id} type="button" aria-pressed={service === id} onClick={() => setService(id)}>{name}</button>
            ))}
          </div>
          <label className="market-search">
            <Search size={17} className="shrink-0 text-ink-3" aria-hidden />
            <span className="sr-only">Search offers</span>
            <input type="search" placeholder="Search methods, models or ENS names" value={query} onChange={(e) => setQuery(e.currentTarget.value)} />
          </label>
          <div className="market-sort">
            <ArrowUpDown size={15} className="text-ink-3" aria-hidden />
            <span className="text-ink-3" aria-hidden>Sort</span>
            <Select label="Sort offers" size="sm" value={sort} onChange={setSort} options={[
              { value: "price", label: "Lowest price", text: "Cheapest answer first" },
              { value: "eta", label: "Fastest answer", text: "Shortest answer time first" },
              { value: "name", label: "Name", text: "A to Z by ENS name" },
            ]} />
          </div>
        </div>
        {err && <div className="px-1 pb-2"><Note icon={Globe} title="ENS Is Unavailable" tone="amber">{err}</Note></div>}
        <div className="market-grid" aria-busy={loading}>
          {rows.map((l) => <OfferCard key={l.name} l={l} onView={() => setOpen(l.name)} />)}
          {service === "all" && !query && LATER_CATEGORIES.map(({ label, question }) => (
            <div key={label} className="later-offer" aria-disabled="true">
              <span className="flex flex-wrap items-center gap-2 text-[15px] font-semibold">{label}<span className="rounded-full bg-white/10 px-2 py-0.5 text-[11px] font-semibold">Coming later</span></span>
              <span className="text-[13px] text-ink-2">Experts will answer {question} No seller can list this yet, because buyer agents do not ask it.</span>
            </div>
          ))}
          {!rows.length && <p className="col-span-full px-3 py-10 text-center text-[14px] text-ink-3" role="status">{loading ? "Resolving offers on Sepolia…" : data ? (service === "chosen" && !chosenNames.length ? "No favored experts yet. Tap the star on a stress test or exit plan to favor one." : "No offer matches this search.") : "Offers are unavailable."}</p>}
        </div>
      </section>

      {viewing && (
        <DetailSheet title={catalogTitle(viewing)} subtitle={`${viewing.name}, ${SERVICE[viewing.service] ?? viewing.service}`} onClose={() => setOpen(undefined)} art={<Avatar l={viewing} size={56} />}>
          <Detail l={viewing} />
          <Link href={`/app/market/${viewing.name.replace(/\.teraan\.eth$/, "")}`} onClick={() => setOpen(undefined)} className="mt-3 inline-flex h-10 w-full items-center justify-center gap-2 rounded-full bg-blue px-4.5 text-[14px] font-semibold text-white shadow-[0_8px_20px_-8px_#2f5be6cc,inset_0_1px_#ffffff38] transition-[background-color,scale] duration-200 hover:bg-blue-hover active:scale-[.97]">Open the full listing page<ArrowRight size={16} aria-hidden /></Link>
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
