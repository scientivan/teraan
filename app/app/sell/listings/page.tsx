"use client";

import Link from "next/link";
import { ChevronRight, List, RefreshCw, Tag } from "lucide-react";
import { BrandMark, brandIcon } from "@/components/brand";
import { Button, ButtonLink, Card, CardHead, Chip, ExtLink, PageHead } from "@/components/ui";
import { catalogDescription, catalogTitle, useMarket } from "@/lib/ui/market";
import { useWallet } from "@/lib/ui/wallet";

export default function YourMethods() {
  const wallet = useWallet();
  const { data, loading, error, retry } = useMarket(wallet.connected);
  const address = wallet.accounts[0]?.toLowerCase();
  const methods = data?.listings.filter((listing) => address && listing.seller?.toLowerCase() === address) ?? [];

  return (
    <div className="flex flex-col gap-3">
      <PageHead icon={List} title="Your Methods" text="Every listing your connected wallet signed, read live from ENS on Sepolia." right={<ButtonLink href="/app/sell" icon={Tag}>Sell a new method</ButtonLink>} />
      <Card>
      {!wallet.connected ? (
        <CardHead icon={Tag} title="Connect Your Wallet" text="Connect the wallet you published with to see your methods."
          right={<ButtonLink href="/app/sell">Sell a method</ButtonLink>} />
      ) : error ? (
        <CardHead icon={brandIcon("ens")} title="Listings Unavailable" text={error}
          right={<Button kind="ghost" icon={RefreshCw} onClick={retry}>Try again</Button>} />
      ) : loading && !data ? (
        <div className="panel p-4 text-sm text-ink-2" role="status">Reading your listings from ENS…</div>
      ) : methods.length === 0 ? (
        <CardHead icon={Tag} title="No Published Methods" text="Your first listing will appear here after you publish it."
          right={<ButtonLink href="/app/sell">Sell a method</ButtonLink>} />
      ) : (
        <div className="panel overflow-x-auto" aria-busy={loading}>
          <table className="data-table">
            <thead><tr><th>Method</th><th>Status</th><th>Version</th><th>Price</th><th>ENS</th><th><span className="sr-only">Open</span></th></tr></thead>
            <tbody>
              {methods.map((listing) => {
                const verified = listing.status === "active" && listing.proofValid;
                const description = catalogDescription(listing);
                return (
                  <tr key={listing.name}>
                    <td className="min-w-48">
                      <Link href={`/app/sell/listings/${listing.name.replace(/\.teraan\.eth$/, "")}`} className="block font-semibold text-ink underline-offset-2 hover:underline">{catalogTitle(listing)}</Link>
                      {description && <span className="block max-w-md text-[13px] text-ink-2 wrap-anywhere">{description}</span>}
                    </td>
                    <td><Chip tone={verified ? "green" : "amber"}>{verified ? "Active" : listing.status === "active" ? "Unverified" : "Revoked"}</Chip></td>
                    <td>{listing.version}</td>
                    <td><span className="flex items-center gap-1.5"><BrandMark id="hbar" size={15} />{listing.price}</span></td>
                    <td><span className="flex items-center gap-1.5"><BrandMark id="ens" size={16} /><ExtLink href={`https://sepolia.app.ens.domains/${listing.name}`}>{listing.name}</ExtLink></span></td>
                    <td><Link href={`/app/sell/listings/${listing.name.replace(/\.teraan\.eth$/, "")}`} aria-label={`Details of ${listing.name}`} className="grid size-8 place-items-center rounded-full hover:bg-white/10"><ChevronRight size={16} aria-hidden /></Link></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      </Card>
    </div>
  );
}
