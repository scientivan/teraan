"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Coins, Droplets, Gauge, HandCoins, Landmark, Layers, RefreshCw, ShieldCheck, Wallet, Waves } from "lucide-react";
import type { Snapshot } from "@/lib/agent/types";
import { useMandate } from "@/lib/ui/store";
import { useWallet } from "@/lib/ui/wallet";
import { Button, Card, CardHead, Chip, Explain, ExtLink, Note, PageHead, Row, fmt, short } from "@/components/ui";

type Data = { snapshot: Snapshot; exposureNow: number; wallet: "demo" | "connected"; loan: { borrower: string; morpho: string; debtUsdc: number; collateralWeth: number } | null };

function slipBps(ladder: { in: number; out: number }[], i: number) {
  const ref = ladder[0].out / ladder[0].in;
  return (1 - ladder[i].out / (ref * ladder[i].in)) * 10000;
}

export default function Portfolio() {
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [mandate] = useMandate();
  const w = useWallet();
  const o = w.discovery?.owner;
  const q = o ? `?hedera=${o.hederaEvm}&uni=${o.uniWallet}&tokenId=${o.tokenId}${w.discovery?.loanWallet ? `&loan=${w.discovery.loanWallet}` : ""}` : "";

  const load = async () => {
    setLoading(true); setError(null);
    try {
      const r = await fetch(`/api/snapshot${q}`);
      if (!r.ok) throw new Error(await r.text());
      setData(await r.json());
    } catch (e) { setError(String(e).slice(0, 160)); } finally { setLoading(false); }
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (!w.busy) load(); }, [q, w.busy]);

  const s = data?.snapshot;
  const parts = s ? [
    { label: "Hedera balance", value: s.hedera.usdc, color: "bg-ink" },
    { label: "Unichain wallet", value: s.unichain.walletUsdc, color: "bg-ink-3" },
    { label: "Inside Uniswap LP", value: s.unichain.lpUsdc, color: "bg-blue" },
  ] : [];
  const total = data?.exposureNow ?? 0;
  const limit = mandate.goal.maxUnits;
  const scale = Math.max(total, limit) * 1.15 || 1;

  return (
    <>
      <PageHead title="Portfolio" text="What the wallet found on Hedera and Unichain, read live from both chains."
        right={<div className="flex items-center gap-2"><Chip tone={data?.wallet === "connected" ? "blue" : "plain"} icon={Wallet}>{data?.wallet === "connected" ? "Your wallet" : "Demo wallets"}</Chip><Button kind="ghost" icon={RefreshCw} onClick={load} disabled={loading}>{loading ? "Reading chains" : "Refresh"}</Button></div>} />
      {w.connected && w.discovery && !w.discovery.owner && <div className="mb-4"><Note icon={Wallet} title="Your wallet is connected, but the demo wallets are shown" tone="amber">The agent needs {w.discovery.missing.join(" and ")} on one of the connected accounts. Until then it reads and trades the demo wallets.</Note></div>}

      {error && <div className="mb-4"><Note icon={Gauge} title="Could not read the chains" tone="amber">{error}. Try Refresh in a few seconds.</Note></div>}

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <div className="panel m-1 p-4">
            <div className="flex items-end justify-between gap-4">
              <div>
                <p className="text-[13px] font-semibold text-ink-2">USDC exposure now</p>
                <p className="text-[40px] font-extrabold leading-none tracking-tight tnum">{s ? fmt(total) : "…"}<span className="ml-2 text-[16px] font-semibold text-ink-3">units</span></p>
              </div>
              <Chip tone={total > limit ? "red" : "blue"} icon={ShieldCheck}>Mandate limit {fmt(limit, 0)}</Chip>
            </div>
            <div className="relative mt-5 h-9 overflow-hidden rounded-lg border border-line-soft bg-card" role="img" aria-label={`Exposure ${fmt(total)} units against limit ${limit}`}>
              <div className="flex h-full">
                {parts.map((p) => <div key={p.label} className={`${p.color} h-full transition-[width] duration-700`} style={{ width: `${(p.value / scale) * 100}%` }} />)}
              </div>
              <div className="absolute inset-y-0 border-l-2 border-dashed border-red" style={{ left: `${(limit / scale) * 100}%` }} />
            </div>
            <div className="mt-3 grid gap-2 sm:grid-cols-3">
              {parts.map((p) => (
                <div key={p.label} className="flex items-center gap-2 rounded-lg bg-card px-2.5 py-2">
                  <span className={`size-2.5 rounded-sm ${p.color}`} />
                  <span className="text-[12.5px] text-ink-2">{p.label}</span>
                  <span className="ml-auto text-[13px] font-bold tnum">{fmt(p.value)}</span>
                </div>
              ))}
            </div>
          </div>
          <CardHead title="One asset, three places" text={<>The same stablecoin sits in a Hedera balance, an Unichain wallet, and inside a Uniswap position. The LP part grows when ETH rises, which is the risk the agent watches.<Explain term="Exposure">How many USDC units you hold in total. The cap in your mandate is the most you want to hold, even after an ETH move.</Explain></>} />
        </Card>

        <Card>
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
                      <span className="rounded bg-ink px-1.5 text-[11px] font-bold text-white tnum">{fmt(p, 0)}</span>
                      <span className="h-5 w-0.5 bg-ink" />
                    </div>
                  </div>
                  <div className="flex justify-between text-[12px] font-semibold text-ink-3 tnum"><span>{fmt(pa, 0)}</span><span>USDC per WETH</span><span>{fmt(pb, 0)}</span></div>
                </>
              );
            })() : <div className="h-[74px]" />}
          </div>
          <Row icon={Coins} label="USDC in position" value={s ? fmt(s.unichain.lpUsdc) : "…"} />
          <Row icon={Droplets} label="WETH in position" value={s ? fmt(s.unichain.lpEth, 5) : "…"} />
          <Row icon={Layers} label="Position" value={s ? <ExtLink href={`https://sepolia.uniscan.xyz/token/0xB7F724d6dDDFd008eFf5cc2834edDE5F9eF0d075?a=${s.unichain.tokenId}`}>#{s.unichain.tokenId}</ExtLink> : "…"} />
          <CardHead title="Uniswap v3 LP on Unichain" text={<>WETH and USDC, 0.3% pool. Inside the blue range the position holds both tokens.<Explain term="LP position">You lent two tokens to a trading pool and earn fees. As ETH moves, the pool swaps your tokens, so the USDC inside changes.</Explain></>} />
        </Card>
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {[
          { title: "SaucerSwap quotes on Hedera", text: "USDC to HBAR at several sizes. Bigger trades get a worse price.", icon: Landmark, ladder: s?.hedera.usdcToHbar, unit: "HBAR", d: 3 },
          { title: "Uniswap quotes on Unichain", text: "USDC to WETH at several sizes, from the QuoterV2 contract.", icon: Waves, ladder: s?.unichain.usdcToWeth, unit: "WETH", d: 6 },
        ].map((q) => (
          <Card key={q.title}>
            <div className="panel m-1 overflow-hidden">
              <table className="w-full text-[13px]">
                <thead><tr className="text-left text-ink-3"><th className="px-3 py-2 font-semibold">USDC in</th><th className="px-3 py-2 font-semibold">{q.unit} out</th><th className="px-3 py-2 text-right font-semibold">Price impact</th></tr></thead>
                <tbody>
                  {(q.ladder ?? []).map((r, i, arr) => (
                    <tr key={r.in} className="border-t border-line-soft bg-card tnum">
                      <td className="px-3 py-1.5 font-semibold">{fmt(r.in, 0)}</td>
                      <td className="px-3 py-1.5">{fmt(r.out, q.d)}</td>
                      <td className="px-3 py-1.5 text-right font-semibold">{fmt(slipBps(arr, i) / 100, 2)}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <CardHead icon={q.icon} title={q.title} text={q.text} />
          </Card>
        ))}

        <Card>
          <div className="panel m-1">
            <Row icon={Landmark} label="Debt on Morpho" value={data?.loan ? `${fmt(data.loan.debtUsdc, 4)} USDC` : data ? "No loan" : "…"} />
            <Row icon={Droplets} label="Collateral" value={data?.loan ? `${fmt(data.loan.collateralWeth, 4)} WETH` : "…"} />
            <Row icon={Wallet} label="Borrower" value={data?.loan ? <ExtLink href={`https://sepolia.uniscan.xyz/address/${data.loan.borrower}`}>{short(data.loan.borrower, 4)}</ExtLink> : "…"} />
          </div>
          <CardHead icon={HandCoins} title="Loan on Morpho Blue, Unichain" text={<>A USDC loan backed by WETH, read from the Morpho contract{data?.loan ? <> at <ExtLink href={`https://sepolia.uniscan.xyz/address/${data.loan.morpho}`}>{short(data.loan.morpho, 4)}</ExtLink></> : ""}.<Explain term="Loan with collateral">You borrowed USDC and locked WETH as a deposit. Repaying the USDC unlocks the WETH. If ETH falls too far, the deposit can be sold to cover the loan.</Explain></>} />
        </Card>
      </div>

      <Card className="mt-4">
        <div className="grid gap-2 p-1 md:grid-cols-3">
          <Link href="/app/mandate" className="panel group flex items-center gap-3 p-3 transition-colors hover:border-blue">
            <ShieldCheck size={18} className="text-blue" aria-hidden />
            <span className="flex-1"><span className="block text-[14px] font-bold">Limit stablecoin exposure</span><span className="block text-[12.5px] text-ink-2">Keep the USDC above under a cap, even if ETH moves</span></span>
            <ArrowRight size={16} className="text-ink-3 transition-transform group-hover:translate-x-0.5" aria-hidden />
          </Link>
          <Link href="/app/agent?goal=lp" className="panel group flex items-center gap-3 p-3 transition-colors hover:border-blue">
            <Layers size={18} className="text-blue" aria-hidden />
            <span className="flex-1"><span className="block text-[14px] font-bold">Reset the LP range</span><span className="block text-[12.5px] text-ink-2">Ask an expert for a safer range on a small test position</span></span>
            <ArrowRight size={16} className="text-ink-3 transition-transform group-hover:translate-x-0.5" aria-hidden />
          </Link>
          <Link href="/app/agent?goal=repay" className="panel group flex items-center gap-3 p-3 transition-colors hover:border-blue">
            <Coins size={18} className="text-blue" aria-hidden />
            <span className="flex-1"><span className="block text-[14px] font-bold">Repay the loan</span><span className="block text-[12.5px] text-ink-2">{data?.loan ? `Clear ${fmt(data.loan.debtUsdc, 2)} USDC on Morpho, swapping only the shortfall` : "Clear a Morpho loan, swapping only the shortfall"}</span></span>
            <ArrowRight size={16} className="text-ink-3 transition-transform group-hover:translate-x-0.5" aria-hidden />
          </Link>
        </div>
        <CardHead title="Pick what you want done" text="Goals are offered from what the wallet found. All three run on testnet from the Agent page." />
      </Card>
    </>
  );
}
