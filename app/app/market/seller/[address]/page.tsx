"use client";
// A seller's profile: the address that signed the listings, and every listing it signed,
// read live from ENS. This is what an agent trusts when it picks between two sellers.
import { Suspense } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, ExternalLink, UserCheck } from "lucide-react";
import { OfferCard, isVerified } from "@/components/listing";
import { BrandMark } from "@/components/brand";
import { short } from "@/components/ui";
import { useMarket } from "@/lib/ui/market";
import { useRouter } from "next/navigation";

function Body() {
  const address = String(useParams().address ?? "");
  const router = useRouter();
  const { data, loading, error } = useMarket();
  const listings = data?.listings.filter((l) => l.seller?.toLowerCase() === address.toLowerCase()) ?? [];
  const verified = listings.filter(isVerified).length;
  const payees = [...new Set(listings.map((l) => l.payTo).filter(Boolean))];
  return (
    <div className="flex flex-col gap-3">
      <Link href="/app/market" className="inline-flex w-fit items-center gap-1.5 rounded-full px-2 py-1 text-[13px] font-semibold text-ink-2 hover:bg-white/10 hover:text-ink"><ArrowLeft size={15} aria-hidden />Market</Link>
      <header className="glass-tile flex flex-wrap items-center gap-4">
        <span className="grid size-14 shrink-0 place-items-center rounded-full bg-blue text-[20px] font-bold text-white">{address.slice(2, 4).toUpperCase()}</span>
        <div className="min-w-0 flex-1">
          <h1 className="text-[24px] font-semibold leading-tight tracking-tight">Seller {short(address, 4)}</h1>
          <p className="mt-0.5 text-[13.5px] text-ink-2">{loading && !data ? "Reading listings from ENS…" : error ? error : `${listings.length} listings signed by this address, ${verified} verified.`}</p>
        </div>
        <a href={`https://sepolia.etherscan.io/address/${address}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-blue-ink underline underline-offset-2"><BrandMark id="ethereum" size={15} />Address on Etherscan<ExternalLink size={13} aria-hidden /></a>
      </header>
      {payees.length > 0 && (
        <section className="glass-tile flex flex-wrap items-center gap-3">
          <UserCheck size={18} aria-hidden />
          <span className="text-[14px] font-semibold">Paid on Hedera to</span>
          {payees.map((p) => <a key={p} href={`https://hashscan.io/testnet/account/${p}`} target="_blank" rel="noreferrer" className="offer-chip hover:bg-white/10"><BrandMark id="hedera" size={14} />{p}</a>)}
        </section>
      )}
      <div className="grid gap-3" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(268px, 1fr))" }}>
        {listings.map((l) => <OfferCard key={l.name} l={l} onView={() => router.push(`/app/market/${l.name.replace(/\.teraan\.eth$/, "")}`)} />)}
      </div>
      {!loading && data && !listings.length && <p className="glass-tile text-[14px] text-ink-2">No listing on ENS is signed by this address.</p>}
    </div>
  );
}

export default function SellerProfile() {
  return <Suspense fallback={null}><Body /></Suspense>;
}
