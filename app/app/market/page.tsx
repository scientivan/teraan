"use client";
import { useEffect, useState } from "react";
import { BadgeCheck, Bot, Cpu, FileLock2, Fingerprint, Globe, KeyRound, Lock, RefreshCw, Scale, ShieldCheck, Store, Timer, UserCheck, Wallet } from "lucide-react";
import type { ResolvedListing } from "@/lib/ens/read";
import { Button, ButtonLink, Card, CardHead, Chip, ExtLink, Note, PageHead, Row, short } from "@/components/ui";

const SERVICE: Record<string, string> = { stress_test: "Stress test", exit_plan: "Exit plan", lp_range: "LP range", debt_repay: "Debt repayment" };
const ORDER = ["stress_test", "exit_plan", "lp_range", "debt_repay"];

// The four people or programs in the market, each with the one thing they do here.
const ACTORS = [
  { icon: Store, who: "Seller", does: "Publishes a version", text: "Writes price, model, method hash, and endpoint under its own ENS name." },
  { icon: ShieldCheck, who: "Verifier", does: "Verifies or revokes", text: "Signs the status and proof of each version with a separate key." },
  { icon: Bot, who: "Buyer agent", does: "Compares and buys", text: "Picks the cheapest verified offer that answers its question, pays over x402." },
  { icon: UserCheck, who: "Wallet owner", does: "Approves actions", text: "Sets the mandate and signs every trade. Answers are paid only from the HBAR budget in the mandate." },
];

function Listing({ l }: { l: ResolvedListing }) {
  return (
    <div className="panel flex flex-col">
      <div className="flex items-center gap-2 border-b border-line-soft px-3 py-2.5">
        <span className="min-w-0 text-[16px] font-bold wrap-anywhere">{l.name}</span>
        <span className="ml-auto flex gap-1.5">
          {l.status === "active" && l.proofValid ? <Chip tone="blue" icon={BadgeCheck} title="Verifier signature over these records is valid">Verified</Chip> : <Chip tone="red">{l.status}</Chip>}
        </span>
      </div>
      <Row icon={Timer} label="Price and time" value={`${l.price}, about ${l.etaSec}s`} />
      <Row icon={Cpu} label="Model promised" value={l.model.split(",")[0]} />
      <Row icon={Fingerprint} label="Method hash" value={<span title={l.methodHash}>{short(l.methodHash, 5)}</span>} />
      <Row icon={Wallet} label="Paid to" value={<ExtLink href={`https://hashscan.io/testnet/account/${l.payTo}`}>{l.payTo}</ExtLink>} />
      <div className="flex flex-wrap gap-1.5 px-3 py-2.5">{l.coverage.scenarios.map((x) => <Chip key={x} tone="plain">{x.replace("_", " ")}</Chip>)}{l.coverage.chains.map((c) => <Chip key={c}>{c}</Chip>)}</div>
      <div className="mt-auto border-t border-line-soft px-3 py-2.5 text-[13px] font-semibold">Version {l.version}. <ExtLink href={`https://sepolia.app.ens.domains/${l.name}`}>Open the ENS records</ExtLink></div>
    </div>
  );
}

export default function Market() {
  const [data, setData] = useState<{ resolvedAt: string; listings: ResolvedListing[] } | null>(null);
  const [revision, setRevision] = useState(0);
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
  const by = (svc: string) => (data?.listings ?? []).filter((l) => l.service === svc);
  const stress = by("stress_test");
  const sellers = new Set((data?.listings ?? []).map((l) => l.payTo)).size;

  return (
    <>
      <PageHead title="Market" text="Every offer below is read from ENS on Sepolia when this page loads. Nothing here is hard coded."
        right={
          <div className="flex flex-wrap items-center gap-2">
            {data && (
              <Chip icon={Globe}>
                <span className="whitespace-normal">{data.listings.length} listings, {sellers} payout accounts, resolved {new Date(data.resolvedAt).toLocaleTimeString()}</span>
              </Chip>
            )}
            <Button kind="ghost" icon={RefreshCw} onClick={() => setRevision((value) => value + 1)} disabled={loading}>{loading ? "Resolving" : "Resolve again"}</Button>
            <ButtonLink href="/app/sell" icon={Store}>Sell an answer</ButtonLink>
          </div>
        } />
      {err && <div className="mb-4"><Note icon={Globe} title="ENS could not be read" tone="amber">{err}</Note></div>}

      <div className="mb-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {ACTORS.map((a) => (
          <Card key={a.who}>
            <div className="panel m-1 flex items-center gap-3 p-3"><span className="grid size-9 place-items-center rounded-lg bg-blue text-white"><a.icon size={18} aria-hidden /></span><span className="text-[16px] font-bold">{a.does}</span></div>
            <CardHead title={a.who} text={a.text} />
          </Card>
        ))}
      </div>

      <Card className="mb-4">
        <div className="m-1 grid gap-2 md:grid-cols-2">
          {stress.length ? stress.map((l) => <Listing key={l.name} l={l} />) : [0, 1].map((i) => <div key={i} className="h-64 animate-pulse rounded-xl bg-paper" />)}
        </div>
        <CardHead icon={Scale} title="Stress test, two sellers compete" text="Same output format, different methods. One tests fixed ETH shocks, the other also replays price paths. When both cover the question the cheaper one wins; when the mandate asks for path replay, only the seller that covers it qualifies." />
      </Card>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {ORDER.slice(1).map((svc) => (
          <Card key={svc}>
            <div className="m-1 flex flex-1 flex-col">{by(svc).length ? by(svc).map((l) => <Listing key={l.name} l={l} />) : <div className="h-64 animate-pulse rounded-xl bg-paper" />}</div>
            <CardHead title={SERVICE[svc]} text={svc === "exit_plan" ? "Bought after a stress test, when the route still changes the plan." : svc === "lp_range" ? "Compares candidate ranges from the Uniswap pool state." : "Sizes a loan repayment and the swap for the shortfall."} />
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
