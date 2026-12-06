"use client";
import { type CSSProperties, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Coins, Droplets, Gauge, HandCoins, Landmark, Layers, RefreshCw, ShieldCheck, Wallet, Waves } from "lucide-react";
import type { Snapshot } from "@/lib/agent/types";
import { useMandate } from "@/lib/ui/store";
import { useWallet } from "@/lib/ui/wallet";
import { Button, Card, CardHead, Chip, Explain, ExtLink, Note, PageHead, Row, fmt, short } from "@/components/ui";

type Data = { snapshot: Snapshot; exposureNow: number; wallet: "demo" | "connected"; loan: { borrower: string; morpho: string; debtUsdc: number; collateralWeth: number } | null };

function ExposureDial({ total, limit }: { total?: number; limit: number }) {
  const ratio = total === undefined ? 0 : limit > 0 ? total / limit : Number(total > 0);
  const over = total !== undefined && total > limit;
  const arc = `${Math.min(1, Math.max(0, ratio)) * 260}deg`;

  return (
    <div className="exposure-dial" data-over-limit={over || undefined} style={{ "--arc": arc } as CSSProperties}>
      <div className="mt-6 text-center">
        <p className="text-[36px] font-semibold leading-none tracking-tight tnum">
          {total === undefined ? "—" : fmt(total)}
        </p>
        <p className="mt-1.5 text-xs font-medium text-ink-2">USDC across chains</p>
      </div>
    </div>
  );
}

function slipBps(ladder: { in: number; out: number }[], i: number) {
  const ref = ladder[0].out / ladder[0].in;
  return (1 - ladder[i].out / (ref * ladder[i].in)) * 10000;
}

export default function Portfolio() {
  const [result, setResult] = useState<{ query: string; revision: number; data?: Data; error?: string }>();
  const [revision, setRevision] = useState(0);
  const [mandate] = useMandate();
  const w = useWallet();
  const o = w.discovery?.owner;
  const q = o ? `?hedera=${o.hederaEvm}&uni=${o.uniWallet}&tokenId=${o.tokenId}${w.discovery?.loanWallet ? `&loan=${w.discovery.loanWallet}` : ""}` : "";
  const current = result?.query === q ? result : undefined;
  const data = current?.data;
  const loading = w.busy || current?.revision !== revision;
  const error = loading ? undefined : current?.error;

  useEffect(() => {
    if (w.busy) return;
    const abort = new AbortController();
    fetch(`/api/snapshot${q}`, { signal: abort.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error(await response.text());
        return response.json() as Promise<Data>;
      })
      .then((snapshot) => {
        if (!abort.signal.aborted) setResult({ query: q, revision, data: snapshot });
      })
      .catch((reason: unknown) => {
        if (!abort.signal.aborted) setResult((previous) => ({
          query: q,
          revision,
          data: previous?.query === q ? previous.data : undefined,
          error: String(reason).slice(0, 160),
        }));
      });
    return () => abort.abort();
  }, [q, w.busy, revision]);

  const s = data?.snapshot;
  const parts = s ? [
    { label: "Hedera balance", value: s.hedera.usdc, color: "bg-[#e4ae78]" },
    { label: "Unichain wallet", value: s.unichain.walletUsdc, color: "bg-[#8da8ff]" },
    { label: "Inside Uniswap LP", value: s.unichain.lpUsdc, color: "bg-[#85c8bd]" },
  ] : [];
  const total = data?.exposureNow;
  const limit = mandate.goal.maxUnits;

  return (
    <>
      <PageHead title="Portfolio" text="Live balances, liquidity, and debt across Hedera and Unichain."
        right={<div className="flex flex-wrap items-center gap-2">
          {data && <Chip tone={data.wallet === "connected" ? "blue" : "plain"} icon={Wallet}>{data.wallet === "connected" ? "Your wallet data" : "Demo wallet data"}</Chip>}
          <Button kind="ghost" icon={RefreshCw} onClick={() => setRevision((value) => value + 1)} disabled={loading}>{loading ? "Reading chains" : "Refresh"}</Button>
        </div>} />
      {w.connected && w.discovery && !w.discovery.owner && <div className="mb-4"><Note icon={Wallet} title="Your wallet is connected, but the demo wallets are shown" tone="amber">The agent needs {w.discovery.missing.join(" and ")} on one of the connected accounts. Until then it reads and trades the demo wallets.</Note></div>}

      {error && <div className="mb-4"><Note icon={Gauge} title="Could not read the chains" tone="amber">{error}. Try Refresh in a few seconds.</Note></div>}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-[1.15fr_1fr_1fr]">
        <Card className="md:row-span-2">
          <CardHead title="Stablecoin exposure" text={<>Hedera wallet, Unichain wallet, and Uniswap LP.<Explain term="Exposure">How many USDC units you hold in total. The cap in your mandate is the most you want to hold, even after an ETH move.</Explain></>} />
          <div className="grow px-3 pt-4 pb-2">
            <ExposureDial total={total} limit={limit} />
            <div className="mb-3 text-center">
              <Chip tone={total !== undefined && total > limit ? "red" : "plain"} icon={ShieldCheck}>Mandate limit {fmt(limit, 0)} USDC</Chip>
            </div>
            <ul className="divide-y divide-line-soft">
              {parts.map((p) => (
                <li key={p.label} className="flex items-center gap-2 py-2 text-[13px]">
                  <span className={`size-2 shrink-0 rounded-full ${p.color}`} aria-hidden />
                  <span className="text-ink-2">{p.label}</span>
                  <span className="ml-auto font-semibold tnum">{fmt(p.value)}</span>
                </li>
              ))}
            </ul>
          </div>
        </Card>

        <Card>
          <CardHead icon={Waves} title="Uniswap v3 liquidity" text={<>WETH and USDC on Unichain, 0.3% pool.<Explain term="LP position">You lent two tokens to a trading pool and earn fees. As ETH moves, the pool swaps your tokens, so the USDC inside changes.</Explain></>} />
          <div className="panel m-1 p-4">
            {s ? (() => {
              const { pa, pb, p } = s.unichain.lp;
              const lo = pa * 0.9, hi = pb * 1.1, pos = (x: number) => `${((x - lo) / (hi - lo)) * 100}%`;
              return (
                <>
                  <div className="relative h-14">
                    <div className="absolute inset-x-0 top-6 h-2 rounded-full bg-line-soft" />
                    <div className="absolute top-6 h-2 rounded-full bg-blue" style={{ left: pos(pa), width: `calc(${pos(pb)} - ${pos(pa)})` }} />
                    <div className="absolute top-2 flex -translate-x-1/2 flex-col items-center" style={{ left: pos(p) }}>
                      <span className="rounded bg-blue-soft px-1.5 text-[11px] font-bold text-blue-ink tnum">{fmt(p, 0)}</span>
                      <span className="h-5 w-0.5 bg-ink" />
                    </div>
                  </div>
                  <div className="flex justify-between text-[12px] font-semibold text-ink-3 tnum"><span>{fmt(pa, 0)}</span><span>USDC per WETH</span><span>{fmt(pb, 0)}</span></div>
                </>
              );
            })() : <div className="grid h-[74px] place-items-center text-[13px] text-ink-3">{error ? "Range unavailable" : "Reading the LP range…"}</div>}
          </div>
          <Row icon={Coins} label="USDC in position" value={s ? fmt(s.unichain.lpUsdc) : "…"} />
          <Row icon={Droplets} label="WETH in position" value={s ? fmt(s.unichain.lpEth, 5) : "…"} />
          <Row icon={Layers} label="Position" value={s ? <ExtLink href={`https://sepolia.uniscan.xyz/token/0xB7F724d6dDDFd008eFf5cc2834edDE5F9eF0d075?a=${s.unichain.tokenId}`}>#{s.unichain.tokenId}</ExtLink> : "…"} />
        </Card>

        <Card>
          <CardHead icon={HandCoins} title="Morpho Blue loan" text={<>USDC debt backed by WETH on Unichain{data?.loan ? <> · <ExtLink href={`https://sepolia.uniscan.xyz/address/${data.loan.morpho}`}>Market {short(data.loan.morpho, 4)}</ExtLink></> : ""}.<Explain term="Loan with collateral">You borrowed USDC and locked WETH as a deposit. Repaying the USDC unlocks the WETH. If ETH falls too far, the deposit can be sold to cover the loan.</Explain></>} />
          <div className="panel m-1">
            <Row icon={Landmark} label="Debt on Morpho" value={data?.loan ? `${fmt(data.loan.debtUsdc, 4)} USDC` : data ? "No loan" : "—"} />
            <Row icon={Droplets} label="Collateral" value={data?.loan ? `${fmt(data.loan.collateralWeth, 4)} WETH` : "—"} />
            <Row icon={Wallet} label="Borrower" value={data?.loan ? <ExtLink href={`https://sepolia.uniscan.xyz/address/${data.loan.borrower}`}>{short(data.loan.borrower, 4)}</ExtLink> : "—"} />
          </div>
        </Card>
        <Card className="md:col-span-2">
          <CardHead title="Choose an agent goal" />
          <div className="grid gap-2 p-1 md:grid-cols-3">
            <Link href="/app/mandate" className="panel goal-primary group flex items-center gap-2 p-3 transition-colors">
              <ShieldCheck size={18} className="shrink-0" aria-hidden />
              <span className="flex-1"><span className="block text-[14px] font-semibold">Limit exposure</span><span className="block text-[12.5px] text-ink-2">Keep USDC under a cap if ETH moves</span></span>
              <ArrowRight size={16} className="shrink-0 text-ink-3 transition-transform group-hover:translate-x-0.5" aria-hidden />
            </Link>
            <Link href="/app/agent?goal=lp" className="panel group flex items-center gap-2 p-3 transition-colors hover:border-blue">
              <Layers size={18} className="shrink-0 text-blue" aria-hidden />
              <span className="flex-1"><span className="block text-[14px] font-semibold">Reset the LP range</span><span className="block text-[12.5px] text-ink-2">Get an expert recommendation</span></span>
              <ArrowRight size={16} className="shrink-0 text-ink-3 transition-transform group-hover:translate-x-0.5" aria-hidden />
            </Link>
            <Link href="/app/agent?goal=repay" className="panel group flex items-center gap-2 p-3 transition-colors hover:border-blue">
              <Coins size={18} className="shrink-0 text-blue" aria-hidden />
              <span className="flex-1"><span className="block text-[14px] font-semibold">Repay the loan</span><span className="block text-[12.5px] text-ink-2">{data?.loan ? `Clear ${fmt(data.loan.debtUsdc, 2)} USDC on Morpho` : "Clear a Morpho loan"}</span></span>
              <ArrowRight size={16} className="shrink-0 text-ink-3 transition-transform group-hover:translate-x-0.5" aria-hidden />
            </Link>
          </div>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        {[
          { title: "SaucerSwap quotes", text: "Hedera · USDC to HBAR", icon: Landmark, ladder: s?.hedera.usdcToHbar, unit: "HBAR", d: 3 },
          { title: "Uniswap quotes", text: "Unichain · USDC to WETH", icon: Waves, ladder: s?.unichain.usdcToWeth, unit: "WETH", d: 6 },
        ].map((q) => (
          <Card key={q.title}>
            <CardHead icon={q.icon} title={q.title} text={q.text} />
            <div className="panel m-1 overflow-x-auto">
              <table className="w-full text-[13px]">
                <thead><tr className="text-left text-ink-3"><th className="px-3 py-2 font-semibold">USDC in</th><th className="px-3 py-2 font-semibold">{q.unit} out</th><th className="px-3 py-2 text-right font-semibold">Price impact</th></tr></thead>
                <tbody>
                  {q.ladder?.length ? q.ladder.map((r, i, arr) => (
                    <tr key={r.in} className="border-t border-line-soft tnum">
                      <td className="px-3 py-1.5 font-semibold">{fmt(r.in, 0)}</td>
                      <td className="px-3 py-1.5">{fmt(r.out, q.d)}</td>
                      <td className="px-3 py-1.5 text-right font-semibold">{fmt(slipBps(arr, i) / 100, 2)}%</td>
                    </tr>
                  )) : <tr><td colSpan={3} className="px-3 py-3 text-ink-3">{s || error ? "Quotes unavailable" : "Reading quotes…"}</td></tr>}
                </tbody>
              </table>
            </div>
          </Card>
        ))}
      </div>
    </>
  );
}
