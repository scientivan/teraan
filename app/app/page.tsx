"use client";
import { type CSSProperties, type KeyboardEvent, useEffect, useId, useState } from "react";
import Link from "next/link";
import { ArrowRight, Coins, Gauge, Layers, RefreshCw, ShieldCheck, Target, Wallet } from "lucide-react";
import type { Snapshot } from "@/lib/agent/types";
import { useMandate } from "@/lib/ui/store";
import { useWallet } from "@/lib/ui/wallet";
import { DetailSheet } from "@/components/detail-sheet";
import { Button, ButtonLink, Card, CardHead, Chip, Explain, ExtLink, Note, PageHead, Row, fmt, short } from "@/components/ui";
import { BrandMark, brandIcon } from "@/components/brand";

const BALANCE_TABS = [
  { label: "All balances", source: "all" },
  { label: "Hedera", source: "hedera" },
  { label: "Unichain", source: "unichain" },
];

type Data = { snapshot: Snapshot; exposureNow: number; wallet: "demo" | "connected"; loan: { borrower: string; morpho: string; debtUsdc: number; collateralWeth: number } | null };

function ExposureDial({ total, limit, preview }: { total?: number; limit: number; preview: boolean }) {
  const ratio = total === undefined ? 0 : limit > 0 ? total / limit : Number(total > 0);
  const over = total !== undefined && total > limit;
  const arc = `${Math.min(1, Math.max(0, ratio)) * 260}deg`;

  return (
    <div className="exposure-dial" data-over-limit={over || undefined} style={{ "--arc": arc } as CSSProperties}>
      <div className="mt-5 text-center">
        <p className="text-[36px] font-semibold leading-none tracking-tight tnum">{total === undefined ? "—" : fmt(total)}</p>
        <p className="mt-1 text-xs font-medium text-ink-2">USDC across chains</p>
        <p className="mt-2 text-xs font-semibold">{preview ? "Preview cap" : "Mandate cap"} {fmt(limit, 0)} USDC</p>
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
  const [activeTab, setActiveTab] = useState(0);
  const [preview, setPreview] = useState(false);
  const [previewCap, setPreviewCap] = useState<number>();
  const [detail, setDetail] = useState<"liquidity" | "loan">();
  const tabsId = useId();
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
    { source: "hedera", label: "Hedera balance", value: s.hedera.usdc, brand: "hedera" as const },
    { source: "unichain", label: "Unichain wallet", value: s.unichain.walletUsdc, brand: "unichain" as const },
    { source: "unichain", label: "Inside Uniswap LP", value: s.unichain.lpUsdc, brand: "uniswap" as const },
  ] : [];
  const total = data?.exposureNow;
  const limit = mandate.goal.maxUnits;
  const trialLimit = previewCap ?? Math.round(limit);
  const comparedLimit = preview ? trialLimit : limit;
  const aboveCap = total !== undefined && total > comparedLimit;
  const capMaximum = Math.max(500, Math.ceil(Math.max(total ?? 0, limit) * 1.5 / 50) * 50);
  const selectedSource = BALANCE_TABS[activeTab].source;
  const shownParts = selectedSource === "all" ? parts : parts.filter((part) => part.source === selectedSource);
  const lp = s?.unichain.lp;
  const rangePosition = lp
    ? (price: number) => Math.max(0, Math.min(100, (price - lp.pa * 0.9) / (lp.pb * 1.1 - lp.pa * 0.9) * 100))
    : undefined;

  function moveTab(event: KeyboardEvent<HTMLDivElement>) {
    const lastTab = BALANCE_TABS.length - 1;
    const nextTab = {
      ArrowLeft: (activeTab + lastTab) % BALANCE_TABS.length,
      ArrowRight: (activeTab + 1) % BALANCE_TABS.length,
      Home: 0,
      End: lastTab,
    }[event.key];
    if (nextTab === undefined) return;
    event.preventDefault();
    setActiveTab(nextTab);
    event.currentTarget.querySelectorAll<HTMLButtonElement>("button")[nextTab]?.focus();
  }


  return (
    <>
      <PageHead icon={Wallet} title="Portfolio" text="Live balances, liquidity, and debt across Hedera and Unichain."
        right={<div className="flex flex-wrap items-center gap-2">
          {data && <Chip tone={data.wallet === "connected" ? "blue" : "plain"} icon={Wallet}>{data.wallet === "connected" ? "Your wallet data" : "Demo wallet data"}</Chip>}
          <Button kind="ghost" icon={RefreshCw} onClick={() => setRevision((value) => value + 1)} disabled={loading}>{loading ? "Reading chains" : "Refresh"}</Button>
        </div>} />
      {w.connected && w.discovery && !w.discovery.owner && <div className="mb-4"><Note icon={Wallet} title="Your wallet is connected, but the demo wallets are shown" tone="amber">The agent needs {w.discovery.missing.join(" and ")} on one of the connected accounts. Until then it reads and trades the demo wallets.</Note></div>}

      {error && <div className="mb-4"><Note icon={Gauge} title="Could not read the chains" tone="amber">{error}. Try Refresh in a few seconds.</Note></div>}

      <div className="portfolio-grid">
        <section className="glass-tile exposure-tile" aria-labelledby="exposure-title">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 id="exposure-title" className="flex items-center gap-2 text-[19px] font-semibold tracking-tight"><BrandMark id="usdc" size={22} />Stablecoin exposure</h2>
              <p className="text-[13px] text-ink-3">Wallet balances and Uniswap LP</p>
            </div>
            <Explain term="Exposure">USDC held across your wallets and your liquidity position. The mandate cap applies to the combined amount.</Explain>
          </div>
          <div className="my-3">
            <ExposureDial total={total} limit={comparedLimit} preview={preview} />
            <p className="mt-1 min-h-5 text-center text-[13px] font-semibold" aria-live="polite">
              {total === undefined ? <span className="text-ink-3">{error ? "Exposure unavailable" : "Reading exposure…"}</span>
                : <span className={aboveCap ? "text-red" : "text-blue-ink"}>{aboveCap ? `${fmt(total - comparedLimit)} USDC over the cap` : `${fmt(comparedLimit - total)} USDC below the cap`}</span>}
            </p>
          </div>
          <div className="balance-tabs" role="tablist" aria-label="Balance sources" onKeyDown={moveTab}>
            {BALANCE_TABS.map((tab, index) => (
              <button key={tab.source} id={`${tabsId}-tab-${index}`} type="button" role="tab"
                aria-selected={index === activeTab} aria-controls={`${tabsId}-panel`} tabIndex={index === activeTab ? 0 : -1}
                onClick={() => setActiveTab(index)}><span className="inline-flex items-center justify-center gap-1.5">{tab.source !== "all" ? <BrandMark id={tab.source as "hedera" | "unichain"} size={16} /> : <Layers size={15} aria-hidden />}{tab.label}</span></button>
            ))}
          </div>
          <div id={`${tabsId}-panel`} role="tabpanel" aria-labelledby={`${tabsId}-tab-${activeTab}`} tabIndex={0} className="min-h-[104px] pt-2">
            <ul className="divide-y divide-line-soft">
              {shownParts.map((part) => (
                <li key={part.label} className="flex items-center gap-2 py-2 text-[13px]">
                  <BrandMark id={part.brand} size={20} />
                  <span className="text-ink-2">{part.label}</span>
                  <span className="ml-auto font-semibold tnum">{fmt(part.value)}</span>
                </li>
              ))}
            </ul>
            {!s && <p className="p-2 text-[13px] text-ink-3">{error ? "Balances unavailable" : "Reading balances…"}</p>}
          </div>
        </section>

        <section className="glass-tile cap-tile" aria-labelledby="cap-title">
          <div className="cap-art widget-art widget-art-shield" aria-hidden />
          <div className="min-w-0 self-center">
            <h2 id="cap-title" className="text-[19px] font-semibold tracking-tight">Exposure cap</h2>
            <p className="mt-1 text-[13px] text-ink-2">{preview ? "Preview only" : "Current mandate"}</p>
            <p className="mt-3 text-[28px] font-semibold leading-none tracking-tight tnum">{fmt(comparedLimit, 0)}<span className="ml-1.5 text-[13px] text-ink-2">USDC</span></p>
            <Link href="/app/mandate" className="mt-3 inline-flex min-h-9 items-center gap-1.5 text-[13px] font-semibold text-blue-ink hover:underline">Edit mandate <ArrowRight size={14} aria-hidden /></Link>
          </div>
          <div className="cap-tools">
            <button type="button" role="switch" aria-checked={preview} className="glass-switch" onClick={() => setPreview((value) => !value)}>
              <span>Preview cap</span>
              <span className="switch-track" aria-hidden />
            </button>
            <input type="range" min={0} max={capMaximum} step={1} value={preview ? trialLimit : Math.round(limit)}
              onChange={(event) => setPreviewCap(event.currentTarget.valueAsNumber)} disabled={!preview} aria-label="Preview exposure cap"
              aria-valuetext={`${fmt(comparedLimit, 0)} USDC`} className="cap-slider" />
          </div>
        </section>

        <div className="position-tiles">
          <section className="glass-tile liquidity-tile detail-tile" aria-labelledby="liquidity-title">
            <h2 id="liquidity-title" className="flex items-center gap-2 text-[16px] font-semibold"><BrandMark id="uniswap" size={22} />Uniswap liquidity</h2>
            <p className="mt-1 flex items-center gap-1.5 text-xs text-ink-2"><BrandMark id="ethereum" size={14} /><BrandMark id="usdc" size={14} className="-ml-2.5" />WETH / USDC on <BrandMark id="unichain" size={14} />Unichain</p>
            <div className="widget-art widget-art-liquidity" aria-hidden />
            <p className="text-[26px] font-semibold leading-none tracking-tight tnum">{s ? fmt(s.unichain.lpUsdc) : "—"}<span className="ml-1.5 text-xs text-ink-2">USDC in LP</span></p>
            <button type="button" className="detail-trigger" aria-haspopup="dialog" onClick={() => setDetail("liquidity")}>
              Position details <ArrowRight size={15} aria-hidden />
            </button>
          </section>

          <section className="glass-tile loan-tile detail-tile" aria-labelledby="loan-title">
            <h2 id="loan-title" className="flex items-center gap-2 text-[16px] font-semibold"><BrandMark id="morpho" size={22} />Morpho Blue loan</h2>
            <p className="mt-1 flex items-center gap-1.5 text-xs text-ink-3"><BrandMark id="usdc" size={14} />USDC debt on <BrandMark id="unichain" size={14} />Unichain</p>
            <p className="mt-4 text-[26px] font-semibold leading-none tracking-tight tnum">{data?.loan ? fmt(data.loan.debtUsdc, 4) : data ? "No loan" : "—"}{data?.loan && <span className="ml-1.5 text-xs text-ink-2">USDC</span>}</p>
            <div className="widget-art widget-art-vault" aria-hidden />
            <button type="button" className="detail-trigger" aria-haspopup="dialog" onClick={() => setDetail("loan")}>
              Loan details <ArrowRight size={15} aria-hidden />
            </button>
          </section>
        </div>
      </div>

      {detail === "liquidity" && (
        <DetailSheet title="Uniswap liquidity" subtitle="WETH / USDC · Unichain" onClose={() => setDetail(undefined)}
          art={<div className="widget-art widget-art-liquidity" aria-hidden />}>
          <div className="panel p-2">
            <Row icon={brandIcon("usdc")} label="USDC in position" value={s ? fmt(s.unichain.lpUsdc) : "—"} />
            {lp && rangePosition && (
              <div className="rounded-lg bg-black/18 p-2">
                <div className="relative my-1.5 h-1.5 rounded-full bg-white/25" role="img" aria-label={`Current price ${fmt(lp.p, 0)} USDC per WETH, range ${fmt(lp.pa, 0)} to ${fmt(lp.pb, 0)}`}>
                  <div className="absolute inset-y-0 rounded-full bg-white/70" style={{ left: `${rangePosition(lp.pa)}%`, right: `${100 - rangePosition(lp.pb)}%` }} />
                  <div className="absolute top-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white" style={{ left: `${rangePosition(lp.p)}%` }} />
                </div>
                <p className="mt-2 text-center text-xs tnum">{fmt(lp.p, 0)} USDC / WETH</p>
              </div>
            )}
            <Row icon={brandIcon("ethereum")} label="WETH in position" value={s ? fmt(s.unichain.lpEth, 5) : "—"} />
            <Row icon={brandIcon("uniswap")} label="Position" value={s ? <ExtLink href={`https://sepolia.uniscan.xyz/token/0xB7F724d6dDDFd008eFf5cc2834edDE5F9eF0d075?a=${s.unichain.tokenId}`}>#{s.unichain.tokenId}</ExtLink> : "—"} />
            {lp && <>
              <Row label="Lower bound" value={`${fmt(lp.pa, 0)} USDC / WETH`} />
              <Row label="Upper bound" value={`${fmt(lp.pb, 0)} USDC / WETH`} />
            </>}
          </div>
          <div className="mt-4 flex flex-wrap gap-2"><ButtonLink href="/app/agent?goal=lp" icon={Layers}>Review LP range</ButtonLink></div>
        </DetailSheet>
      )}

      {detail === "loan" && (
        <DetailSheet title="Morpho Blue loan" subtitle="USDC debt · Unichain" onClose={() => setDetail(undefined)}
          art={<div className="widget-art widget-art-vault" aria-hidden />}>
          <div className="panel p-2">
            <Row icon={brandIcon("usdc")} label="Debt" value={data?.loan ? `${fmt(data.loan.debtUsdc, 4)} USDC` : data ? "No loan" : "—"} />
            <Row icon={brandIcon("ethereum")} label="Collateral" value={data?.loan ? `${fmt(data.loan.collateralWeth, 4)} WETH` : "—"} />
            <Row icon={Wallet} label="Borrower" value={data?.loan ? <ExtLink href={`https://sepolia.uniscan.xyz/address/${data.loan.borrower}`}>{short(data.loan.borrower, 4)}</ExtLink> : "—"} />
            {data?.loan && <Row icon={brandIcon("morpho")} label="Market" value={<ExtLink href={`https://sepolia.uniscan.xyz/address/${data.loan.morpho}`}>{short(data.loan.morpho, 4)}</ExtLink>} />}
          </div>
          {data?.loan && <div className="mt-4 flex flex-wrap gap-2"><ButtonLink href="/app/agent?goal=repay" icon={Coins}>Review repayment</ButtonLink></div>}
        </DetailSheet>
      )}

      <section aria-labelledby="goals-title" className="mt-4">
        <h2 id="goals-title" className="mb-2 flex items-center gap-2 px-1 text-[16px] font-semibold"><Target size={18} className="text-ink-3" aria-hidden />Choose an agent goal</h2>
        <div className="grid gap-2 md:grid-cols-3">
          {[
            { href: "/app/mandate", icon: ShieldCheck, label: "Limit exposure", text: "Set a cap for USDC exposure" },
            { href: "/app/agent?goal=lp", icon: brandIcon("uniswap"), label: "Reset the LP range", text: "Get an expert recommendation" },
            { href: "/app/agent?goal=repay", icon: brandIcon("morpho"), label: "Repay the loan", text: data?.loan ? `Clear ${fmt(data.loan.debtUsdc, 2)} USDC on Morpho` : "Clear a Morpho loan" },
          ].map(({ href, icon: Icon, label, text }, index) => (
            <Link key={href} href={href} className={`panel group flex items-center gap-3 p-3 transition-colors hover:border-blue ${index === 0 ? "goal-primary" : ""}`}>
              <Icon size={20} className={index === 0 ? "shrink-0" : "shrink-0 text-blue"} aria-hidden />
              <span className="flex-1"><span className="block text-[14px] font-semibold">{label}</span><span className="block text-xs text-ink-2">{text}</span></span>
              <ArrowRight size={15} className="shrink-0 text-ink-3 transition-transform group-hover:translate-x-0.5" aria-hidden />
            </Link>
          ))}
        </div>
      </section>

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        {[
          { title: "SaucerSwap quotes", text: "Hedera testnet, USDC to HBAR", icon: brandIcon("saucerswap"), ladder: s?.hedera.usdcToHbar, unit: "HBAR", d: 3 },
          { title: "Uniswap quotes", text: "Unichain Sepolia, USDC to WETH", icon: brandIcon("uniswap"), ladder: s?.unichain.usdcToWeth, unit: "WETH", d: 6 },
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
