"use client";
// One of the expert's listings: every record as ENS stores it, whether the verifier signed it,
// and where its payments land. Read live from Sepolia; nothing here is cached or invented.
import { Suspense } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, ExternalLink, PenLine, RefreshCw, UserCheck } from "lucide-react";
import { Avatar, Detail, SERVICE, Status } from "@/components/listing";
import { BrandMark } from "@/components/brand";
import { Button, ButtonLink, Note, short } from "@/components/ui";
import { catalogTitle, useMarket } from "@/lib/ui/market";
import { useWallet } from "@/lib/ui/wallet";

function MethodDetailBody() {
  const raw = decodeURIComponent(String(useParams().name ?? ""));
  const ens = raw.endsWith(".teraan.eth") ? raw : `${raw}.teraan.eth`;
  const wallet = useWallet();
  const { data, loading, error, retry } = useMarket();
  const l = data?.listings.find((x) => x.name === ens);
  const mine = !!l?.seller && wallet.accounts.some((a) => a.toLowerCase() === l.seller?.toLowerCase());

  return (
    <div className="flex flex-col gap-3">
      <Link href="/app/sell/listings" className="inline-flex w-fit items-center gap-1.5 rounded-full px-2 py-1 text-[13px] font-semibold text-ink-2 hover:bg-white/10 hover:text-ink"><ArrowLeft size={15} aria-hidden />Your Methods</Link>
      {!l ? (
        <section className="glass-tile flex items-center gap-3">
          <p className="flex-1 text-[14px] text-ink-2" role="status">{loading ? `Reading ${ens} from ENS…` : error ? error : `No listing named ${ens} on ENS.`}</p>
          {!loading && <Button kind="ghost" icon={RefreshCw} onClick={retry}>Read again</Button>}
        </section>
      ) : (
        <>
          <header className="glass-tile flex flex-wrap items-center gap-4">
            <Avatar l={l} size={56} />
            <div className="min-w-0 flex-1">
              <h1 className="text-[24px] font-semibold leading-tight tracking-tight wrap-anywhere">{catalogTitle(l)}</h1>
              <p className="mt-0.5 flex flex-wrap items-center gap-2 text-[13.5px] text-ink-2"><BrandMark id="ens" size={15} />{l.name}<span aria-hidden>·</span>{SERVICE[l.service] ?? l.service}<span aria-hidden>·</span>version {l.version || "unknown"}</p>
            </div>
            <Status l={l} />
            <ButtonLink href={`/app/sell?name=${encodeURIComponent(catalogTitle(l))}`} icon={PenLine}>Publish a new version</ButtonLink>
          </header>
          <div className="grid items-start gap-3 lg:grid-cols-[minmax(0,1fr)_340px]">
            <section className="glass-tile" aria-label="Records on ENS"><Detail l={l} /></section>
            <div className="flex flex-col gap-3">
              <section className="glass-tile flex flex-col gap-2">
                <h2 className="flex items-center gap-2 text-[16px] font-semibold"><BrandMark id="hedera" size={18} />Where Payments Land</h2>
                <p className="text-[13px] text-ink-2">Each answer is paid over x402 straight to this Hedera account, after the buyer&apos;s proof checks pass.</p>
                <div className="panel flex items-center justify-between px-3 py-2.5 text-[13.5px]"><span className="text-ink-3">Payout account</span><span className="font-semibold tnum">{l.payTo || "Not set"}</span></div>
                {l.payTo && <a href={`https://hashscan.io/testnet/account/${l.payTo}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-blue-ink underline underline-offset-2">See received payments on HashScan<ExternalLink size={13} aria-hidden /></a>}
              </section>
              <section className="glass-tile flex flex-col gap-2">
                <h2 className="flex items-center gap-2 text-[16px] font-semibold"><UserCheck size={18} aria-hidden />Signed By</h2>
                <div className="panel flex items-center justify-between px-3 py-2.5 text-[13.5px]"><span className="text-ink-3">Seller address</span><span className="font-semibold">{l.seller ? short(l.seller, 4) : "Teraan"}</span></div>
                {mine
                  ? <Note icon={UserCheck} title="This Is Your Listing">Your connected wallet signed these records, so only you can publish a new version under this name.</Note>
                  : <Note icon={UserCheck} title="Not Signed by Your Wallet" tone="amber">Connect the wallet that published this listing to change it.</Note>}
              </section>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default function MethodDetail() {
  return <Suspense fallback={null}><MethodDetailBody /></Suspense>;
}
