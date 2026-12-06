"use client";
// Shared pieces for showing one ENS listing: Market cards and dialog, and the seller's detail page.
import Link from "next/link";
import { Activity, Fingerprint, Star, Tag, Timer } from "lucide-react";
import { togglePreferredExpert, useMandate } from "@/lib/ui/store";
import type { CatalogListing as ResolvedListing } from "@/lib/ens/read";
import { catalogDescription, catalogTitle } from "@/lib/ui/market";
import { LISTING_LABELS } from "@/lib/agent/market-labels";
import { Chip, short } from "@/components/ui";
import { BrandMark, brandIcon } from "@/components/brand";

export const SERVICE: Record<string, string> = { stress_test: "Stress test", exit_plan: "Exit plan", lp_range: "LP range", debt_repay: "Debt repayment" };
export const ORDER = ["stress_test", "exit_plan", "lp_range", "debt_repay"];
// One solid avatar colour per service, so a row's kind reads at a glance.
export const AVATAR: Record<string, string> = { stress_test: "#7c5ce0", exit_plan: "#d9822b", lp_range: "#1f9e8f", debt_repay: "#3e6bf7" };
export const SERVICE_BRAND: Record<string, "hedera" | "saucerswap" | "uniswap" | "morpho"> = { stress_test: "hedera", exit_plan: "saucerswap", lp_range: "uniswap", debt_repay: "morpho" };
export const QUESTION: Record<string, string> = { stress_test: "USDC at risk if ETH drops", exit_plan: "Trades that cut a position", lp_range: "Safer Uniswap price range", debt_repay: "USDC needed to repay a loan" };
export const priceOf = (l: { price: string }) => Number.parseFloat(l.price) || 0;


export const label = (l: ResolvedListing) => l.name.replace(".teraan.eth", "");
const initials = (l: ResolvedListing) => label(l).replace(/[^a-z]/g, "").slice(0, 2).toUpperCase() || "TE";
const chainIcon = (c: string) => brandIcon(/hedera/i.test(c) ? "hedera" : /unichain/i.test(c) ? "unichain" : "ethereum");
const assetIcon = (a: string) => brandIcon(/usdc/i.test(a) ? "usdc" : /hbar/i.test(a) ? "hbar" : "ethereum");
export const isVerified = (l: ResolvedListing) => l.status === "active" && l.proofValid;

export function Avatar({ l, size = 34 }: { l: ResolvedListing; size?: number }) {
  return <span className="grid shrink-0 place-items-center rounded-full font-bold text-white shadow-[inset_0_1px_#ffffff50]" style={{ width: size, height: size, fontSize: size * 0.36, background: AVATAR[l.service] ?? "#6b7280" }} aria-hidden>{initials(l)}</span>;
}
export function Status({ l }: { l: ResolvedListing }) {
  return isVerified(l) ? <Chip tone="green">Verified</Chip> : <Chip tone="red">{l.status === "active" ? "Unverified" : l.status || "No status"}</Chip>;
}
export function Detail({ l, compact = false }: { l: ResolvedListing; compact?: boolean }) {
  const selfService = !LISTING_LABELS.includes(label(l));
  const description = catalogDescription(l);
  return (
    <div className="flex flex-col items-center text-center">
      <div className="flex w-full flex-col items-center">
        {!compact && <>
          {description && <p className="w-full text-left text-[14px] text-ink-2 wrap-anywhere">{description}</p>}
          <p className="mt-0.5 text-[13.5px] text-ink-3">{SERVICE[l.service] ?? l.service} · version {l.version || "unknown"}</p>
          <div className="mt-2 flex gap-1.5"><Status l={l} />{selfService && <Chip tone="blue">Self-service</Chip>}</div>
        </>}

        <div className={`${compact ? "" : "mt-4 "}grid w-full grid-cols-3 gap-2`}>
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
          <h3 className="mb-1.5 px-1 text-[13px] font-semibold text-ink-2">What It Covers</h3>
          <div className="flex flex-wrap gap-1.5">
            {l.coverage.scenarios.map((s) => <Chip key={s} icon={Activity}>{s.replaceAll("_", " ")}</Chip>)}{l.coverage.chains.map((c) => <Chip key={c} icon={chainIcon(c)}>{c}</Chip>)}{l.coverage.assets.map((a) => <Chip key={a} icon={assetIcon(a)}>{a}</Chip>)}
          </div>
        </div>
        <p className="mt-3 w-full rounded-[14px] bg-black/15 px-3 py-2.5 text-left text-[13px] leading-relaxed text-ink-2">
          {isVerified(l) ? "The verifier's signature matches these records, so a buyer agent may pay this seller after its proof checks pass." : "No valid verifier signature over these records. Buyer Agents skip this offer."}
        </p>
      </div>
    </div>
  );
}


// A real slice of the listing, drawn as the card's picture: what it answers and what it covers.
export function OfferArt({ l }: { l: ResolvedListing }) {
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

export function OfferCard({ l, onView }: { l: ResolvedListing; onView: () => void }) {
  const description = catalogDescription(l);
  const seller = l.seller ? short(l.seller, 4) : "Teraan";
  const [mandate] = useMandate();
  const chosen = mandate.serviceBudget.preferred?.includes(l.name) ?? false;
  // Only services with competing sellers can be narrowed to favored experts.
  const choosable = l.service === "stress_test" || l.service === "exit_plan";
  return (
    <article className="offer-card" data-chosen={chosen || undefined}>
      <OfferArt l={l} />
      <div className="flex items-center gap-2">
        <span className="offer-chip"><BrandMark id={SERVICE_BRAND[l.service] ?? "ens"} size={14} />{SERVICE[l.service] ?? l.service}</span>
        {!LISTING_LABELS.includes(label(l)) && <span className="offer-chip">Self-service</span>}
        {chosen && <span className="offer-chip offer-chip-chosen"><Star size={13} fill="currentColor" aria-hidden />Favored</span>}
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
        <Avatar l={l} size={24} /><span className="truncate">{l.name}</span>{l.seller ? <Link href={`/app/market/seller/${l.seller}`} className="ml-auto shrink-0 text-[12px] text-ink-3 underline-offset-2 hover:text-ink hover:underline">by {seller}</Link> : <span className="ml-auto shrink-0 text-[12px] text-ink-3">by Teraan</span>}
      </div>
      <div className="offer-foot">
        <span className="text-[12.5px] text-ink-3">Per answer <b className="ml-1 inline-flex items-center gap-1 text-[17px] text-ink"><BrandMark id="hbar" size={15} />{l.price || "n/a"}</b></span>
        <span className="flex items-center gap-2">
          {choosable && (
            <button type="button" onClick={() => togglePreferredExpert(l.name)} aria-pressed={chosen}
              aria-label={chosen ? `Remove ${l.name} from my favored experts` : `Add ${l.name} to my favored experts`}
              title={chosen ? "Remove from my favored experts" : "Add to my favored experts. Your agent then pays only favored experts for this service."}
              className={`grid size-10 place-items-center rounded-full transition-colors ${chosen ? "bg-[#ffd590] text-[#3a2a08]" : "bg-white/10 text-ink hover:bg-white/20"}`}>
              <Star size={17} fill={chosen ? "currentColor" : "none"} aria-hidden />
            </button>
          )}
          <button type="button" onClick={onView} className="offer-view" aria-label={`View ${l.name}`}>View</button>
        </span>
      </div>
    </article>
  );
}

// Categories planned for later. Buyers' agents do not ask these questions yet, so they cannot be sold.
export const LATER_CATEGORIES = [
  { label: "Depeg risk", question: "how likely a stablecoin is to drift from its peg?" },
  { label: "Liquidation risk", question: "how close a loan is to liquidation under price moves?" },
  { label: "Yield comparison", question: "where idle assets earn the most within a risk limit?" },
  { label: "Impermanent loss", question: "how much an LP position could lose against holding?" },
];
