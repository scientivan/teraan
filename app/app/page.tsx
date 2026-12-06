"use client";
// Portfolio: what the agent's accounts hold right now, read live from Hedera testnet and
// Unichain Sepolia. Built to fit one screen: exposure, the two positions, goals, quotes.
import { LaterStrip } from "@/components/later";
import { type CSSProperties, type KeyboardEvent, useEffect, useId, useState } from "react";
import Link from "next/link";
import { ArrowRight, Gauge, Layers, ShieldCheck, SlidersHorizontal } from "lucide-react";
import type { Snapshot } from "@/lib/agent/types";
import { updateAgentProgress, useAgentProgress, useMandate, useRuns } from "@/lib/ui/store";
import { useWallet } from "@/lib/ui/wallet";
import { FlowGuide } from "@/components/flow-guide";
import { DetailSheet } from "@/components/detail-sheet";
import { BrandMark, brandIcon, type BrandId } from "@/components/brand";
import { ButtonLink, Explain, ExtLink, Note, Row, fmt, short } from "@/components/ui";
import { useMarket } from "@/lib/ui/market";
import { SERVICE, isVerified, priceOf } from "@/components/listing";
import type { CatalogListing } from "@/lib/ens/read";

// Which services answer questions about each position, so every goal shows its live experts.
const GOAL_SERVICES = { exposure: ["stress_test", "exit_plan"], lp: ["lp_range"], repay: ["debt_repay"] } as const;

// Verified ENS listings that work on one position, cheapest first, each linking to its page.
function ExpertsFor({ listings, services }: { listings: CatalogListing[]; services: readonly string[] }) {
  const rows = listings.filter((l) => services.includes(l.service) && isVerified(l)).sort((a, b) => priceOf(a) - priceOf(b));
  return (
    <section className="mt-4" aria-label="Experts for this position">
      <h3 className="text-[14px] font-semibold">Experts for This Position</h3>
      <p className="text-[12.5px] text-ink-2">Verified listings on ENS. The agent buys one only when its answer could change the plan.</p>
      <div className="panel mt-2 p-1">
        {rows.map((l) => (
          <Link key={l.name} href={`/app/market/${l.name.replace(/\.teraan\.eth$/, "")}`} className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-[13px] hover:bg-white/10">
            <span className="font-semibold">{l.name.replace(/\.teraan\.eth$/, "")}</span>
            <span className="text-ink-3">{SERVICE[l.service]}</span>
            <span className="ml-auto font-semibold tnum">{priceOf(l)} HBAR</span>
            <ArrowRight size={13} aria-hidden />
          </Link>
        ))}
        {!rows.length && <p className="px-2.5 py-2 text-[13px] text-ink-3">No verified listing covers this position right now.</p>}
      </div>
    </section>
  );
}

const BALANCE_TABS = [
  { label: "All", source: "all" },
  { label: "Hedera", source: "hedera" },
  { label: "Unichain", source: "unichain" },
] as const;

type Data = { snapshot: Snapshot; exposureNow: number; wallet: "demo" | "connected"; loan: { borrower: string; morpho: string; debtUsdc: number; collateralWeth: number } | null };

function ExposureDial({ total, limit }: { total?: number; limit: number }) {
  const ratio = total === undefined ? 0 : limit > 0 ? total / limit : Number(total > 0);
  const over = total !== undefined && total > limit;
  return (
    <div className="exposure-dial" data-over-limit={over || undefined} style={{ "--arc": `${Math.min(1, Math.max(0, ratio)) * 260}deg` } as CSSProperties}>
      <div className="mt-3 text-center">
        <p className="text-[30px] font-semibold leading-none tracking-tight tnum">{total === undefined ? "…" : fmt(total)}</p>
        <p className="mt-1 text-[12px] font-medium text-ink-3">USDC across chains</p>
      </div>
    </div>
  );
}

function slipBps(ladder: { in: number; out: number }[], i: number) {
  const ref = ladder[0].out / ladder[0].in;
  return (1 - ladder[i].out / (ref * ladder[i].in)) * 10000;
}

export default function Portfolio() {
  const [result, setResult] = useState<{ query: string; data?: Data; error?: string }>();
  const [activeTab, setActiveTab] = useState(0);
  const [detail, setDetail] = useState<"liquidity" | "loan">();
  const tabsId = useId();
  const [mandate] = useMandate();
  const [progress] = useAgentProgress();
  const [[lastRun]] = useRuns();
  const w = useWallet();
  const { data: market } = useMarket();
  const experts = (goal: keyof typeof GOAL_SERVICES) => (market?.listings ?? []).filter((l) => (GOAL_SERVICES[goal] as readonly string[]).includes(l.service) && isVerified(l)).length;
  const goal = progress.goal ?? (mandate.approvedAt ? "exposure" : undefined);
  const confirmed = !!mandate.approvedAt && (progress.confirmation
    ? progress.confirmation.goal === goal && progress.confirmation.revision === mandate.revision
    : goal === "exposure");
  const complete = confirmed && (goal === "exposure"
    ? !!lastRun && lastRun.decision.mandate.revision === mandate.revision && (lastRun.decision.outcome !== "act" || !!lastRun.execution)
    : !!progress.plan && progress.plan.goal === goal && progress.plan.revision === mandate.revision && progress.plan.complete);
  const o = w.discovery?.owner;
  const q = o ? `?hedera=${o.hederaEvm}&uni=${o.uniWallet}&tokenId=${o.tokenId}${w.discovery?.loanWallet ? `&loan=${w.discovery.loanWallet}` : ""}` : "";
  const current = result?.query === q ? result : undefined;
  const data = current?.data;
  const error = current?.error;

  useEffect(() => {
    if (w.busy) return;
    const abort = new AbortController();
    fetch(`/api/snapshot${q}`, { signal: abort.signal })
      .then(async (r) => { if (!r.ok) throw new Error(await r.text()); return r.json() as Promise<Data>; })
      .then((snapshot) => { if (!abort.signal.aborted) setResult({ query: q, data: snapshot }); })
      .catch((e: unknown) => { if (!abort.signal.aborted) setResult({ query: q, error: String(e).slice(0, 160) }); });
    return () => abort.abort();
  }, [q, w.busy]);

  const s = data?.snapshot;
  const parts: { source: string; label: string; value: number; brand: BrandId }[] = s ? [
    { source: "hedera", label: "Hedera balance", value: s.hedera.usdc, brand: "hedera" },
    { source: "unichain", label: "Unichain wallet", value: s.unichain.walletUsdc, brand: "unichain" },
    { source: "unichain", label: "Inside Uniswap LP", value: s.unichain.lpUsdc, brand: "uniswap" },
  ] : [];
  const total = data?.exposureNow;
  const limit = mandate.goal.maxUnits;
  const aboveCap = total !== undefined && total > limit;
  const source = BALANCE_TABS[activeTab].source;
  const shown = source === "all" ? parts : parts.filter((p) => p.source === source);
  const lp = s?.unichain.lp;
  const rangePosition = lp ? (price: number) => Math.max(0, Math.min(100, (price - lp.pa * 0.9) / (lp.pb * 1.1 - lp.pa * 0.9) * 100)) : undefined;

  function moveTab(e: KeyboardEvent<HTMLDivElement>) {
    const last = BALANCE_TABS.length - 1;
    const next = { ArrowLeft: (activeTab + last) % BALANCE_TABS.length, ArrowRight: (activeTab + 1) % BALANCE_TABS.length, Home: 0, End: last }[e.key];
    if (next === undefined) return;
    e.preventDefault(); setActiveTab(next);
    e.currentTarget.querySelectorAll<HTMLButtonElement>("button")[next]?.focus();
  }

  return (
    <>
      {error && <div className="mb-3"><Note icon={Gauge} title="Could Not Read the Chains" tone="amber">{error}. The page tries again when you come back to it.</Note></div>}

      <FlowGuide title="Buying Answers" steps={[
        { label: "Connect Your Wallet", done: w.connected },
        { label: "Choose a Goal", done: !!goal, href: "/app/agent" },
        { label: "Confirm the Mandate", done: confirmed, href: "/app/agent" },
        { label: "Run the Agent and Approve", done: complete, href: "/app/agent" },
      ]} />
      <div className="pf-grid">
        <section className="glass-tile pf-exposure" aria-labelledby="exposure-title">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 id="exposure-title" className="flex items-center gap-2 text-[16px] font-semibold"><BrandMark id="usdc" size={20} />Stablecoin Exposure</h2>
              <p className="text-[12.5px] text-ink-3">Wallet balances and Uniswap LP</p>
            </div>
            <Explain term="Exposure">USDC held across your wallets and your liquidity position. The mandate cap applies to the combined amount.</Explain>
          </div>
          <ExposureDial total={total} limit={limit} />
          <Link href="/app/agent?goal=exposure" className="mx-auto -mt-1 flex w-fit items-center gap-1.5 rounded-full bg-black/20 px-3 py-1.5 text-[12.5px] font-semibold hover:bg-black/30">
            <ShieldCheck size={14} aria-hidden />Cap {fmt(limit, 0)} USDC
            {total !== undefined && <span className={aboveCap ? "text-red" : "text-green-ink"}>{aboveCap ? `${fmt(total - limit)} over` : `${fmt(limit - total)} below`}</span>}
          </Link>
          <div className="balance-tabs mt-3" role="tablist" aria-label="Balance sources" onKeyDown={moveTab}>
            {BALANCE_TABS.map((tab, i) => (
              <button key={tab.source} id={`${tabsId}-tab-${i}`} type="button" role="tab" aria-selected={i === activeTab} aria-controls={`${tabsId}-panel`} tabIndex={i === activeTab ? 0 : -1} onClick={() => setActiveTab(i)}>
                <span className="inline-flex items-center justify-center gap-1.5">{tab.source !== "all" ? <BrandMark id={tab.source} size={15} /> : <Layers size={14} aria-hidden />}{tab.label}</span>
              </button>
            ))}
          </div>
          <ul id={`${tabsId}-panel`} role="tabpanel" aria-labelledby={`${tabsId}-tab-${activeTab}`} className="mt-1 divide-y divide-line-soft">
            {shown.map((p) => (
              <li key={p.label} className="flex items-center gap-2 py-1.5 text-[13px]"><BrandMark id={p.brand} size={18} /><span className="text-ink-2">{p.label}</span><span className="ml-auto font-semibold tnum">{fmt(p.value)}</span></li>
            ))}
            {!s && <li className="py-2 text-[13px] text-ink-3">{error ? "Balances unavailable" : "Reading balances…"}</li>}
          </ul>
        </section>

        <button type="button" className="glass-tile liquidity-tile pf-tile" aria-haspopup="dialog" onClick={() => setDetail("liquidity")}>
          <span className="flex items-center gap-2 text-[15px] font-semibold"><BrandMark id="uniswap" size={20} />Uniswap Liquidity</span>
          <span className="mt-0.5 flex items-center gap-1.5 text-[12px] text-ink-2"><BrandMark id="unichain" size={13} />WETH / USDC on Unichain</span>
          <span className="widget-art widget-art-liquidity pf-art my-auto" aria-hidden />
          <span className="mt-auto text-[24px] font-semibold leading-none tracking-tight tnum">{s ? fmt(s.unichain.lpUsdc) : "…"}<span className="ml-1.5 text-[12px] text-ink-2">USDC in LP</span></span>
          <span className="mt-2 flex items-center justify-between text-[12.5px] font-semibold">Position details<ArrowRight size={14} aria-hidden /></span>
        </button>

        <button type="button" className="glass-tile pf-tile pf-loan" aria-haspopup="dialog" onClick={() => setDetail("loan")}>
          <span className="flex items-center gap-2 text-[15px] font-semibold"><BrandMark id="morpho" size={20} />Morpho Blue Loan</span>
          <span className="mt-0.5 flex items-center gap-1.5 text-[12px] text-ink-3"><BrandMark id="unichain" size={13} />USDC debt on Unichain</span>
          <span className="widget-art widget-art-vault pf-art my-auto" aria-hidden />
          <span className="mt-auto text-[24px] font-semibold leading-none tracking-tight tnum">{data?.loan ? fmt(data.loan.debtUsdc, 2) : data ? "No loan" : "…"}{data?.loan && <span className="ml-1.5 text-[12px] text-ink-2">{data.loan.debtUsdc > 0 ? "USDC owed" : "USDC owed, repaid"}</span>}</span>
          <span className="mt-2 flex items-center justify-between text-[12.5px] font-semibold">Loan details<ArrowRight size={14} aria-hidden /></span>
        </button>

        <nav aria-label="Agent goals" className="pf-goals md:grid-cols-3">
          {([
            { goal: "exposure", icon: SlidersHorizontal as typeof ShieldCheck, label: "Limit Exposure", text: `Keep USDC under ${fmt(limit, 0)}` },
            { goal: "lp", icon: brandIcon("uniswap"), label: "Reset the LP Range", text: "Ask an expert for a new range" },
            { goal: "repay", icon: brandIcon("morpho"), label: "Repay the Loan", text: data?.loan && data.loan.debtUsdc > 0 ? `Clear ${fmt(data.loan.debtUsdc, 2)} USDC on Morpho` : "Nothing owed on Morpho" },
          ] as const).map(({ goal, icon: Icon, label, text }, i) => (
            <Link key={goal} href={`/app/agent?goal=${goal}`} onNavigate={() => updateAgentProgress({ goal })} className={`panel group flex items-center gap-3 px-3 py-2.5 transition-colors hover:bg-white/10 ${i === 0 ? "goal-primary" : ""}`}>
              <Icon size={18} className="shrink-0" aria-hidden />
              <span className="min-w-0 flex-1"><span className="block text-[13.5px] font-semibold">{label}</span><span className="block truncate text-[12px] text-ink-2">{text}</span></span>
              {market && <span className="grid size-6 shrink-0 place-items-center rounded-full bg-black/25 text-[11.5px] font-bold tnum" title={`${experts(goal)} verified experts on ENS answer questions about this goal`} aria-label={`${experts(goal)} verified experts`}>{experts(goal)}</span>}
              <ArrowRight size={14} className="shrink-0 transition-transform group-hover:translate-x-0.5" aria-hidden />
            </Link>
          ))}
          <LaterStrip className="md:col-span-3" title="More venues for the agent" items={["Aave", "Curve", "Morpho on Base", "Arbitrum", "Bonzo on Hedera"]}
            note="More venues later. Every expert answer is still paid and logged on Hedera, so each new venue adds Hedera transactions." />
        </nav>

        {[
          { key: "saucer", title: "SaucerSwap Quotes", brand: "saucerswap" as const, chain: "hedera" as const, sub: "Hedera testnet, USDC to HBAR", ladder: s?.hedera.usdcToHbar, unit: "HBAR", d: 3 },
          { key: "uni", title: "Uniswap Quotes", brand: "uniswap" as const, chain: "unichain" as const, sub: "Unichain Sepolia, USDC to WETH", ladder: s?.unichain.usdcToWeth, unit: "WETH", d: 6 },
        ].map((qt) => (
          <section key={qt.key} className={`glass-tile p-3 ${qt.key === "saucer" ? "pf-q1" : "pf-q2"}`} aria-label={qt.title}>
            <div className="flex items-center gap-2 px-1">
              <BrandMark id={qt.brand} size={20} />
              <h2 className="text-[15px] font-semibold">{qt.title}</h2>
              <span className="ml-auto flex items-center gap-1.5 text-[12px] text-ink-3"><BrandMark id={qt.chain} size={13} />{qt.sub}</span>
            </div>
            {qt.ladder?.length ? (
              <div className="min-w-0 overflow-x-auto" tabIndex={0} role="region" aria-label={`${qt.title} table`}>
                <table className="data-table quote-strip mt-1.5 text-[12.5px] tnum">
                  <tbody>
                    <tr><th scope="row">USDC in</th>{qt.ladder.map((r) => <td key={r.in} className="font-semibold text-ink">{fmt(r.in, 0)}</td>)}</tr>
                    <tr><th scope="row">{qt.unit} out</th>{qt.ladder.map((r) => <td key={r.in}>{fmt(r.out, qt.d)}</td>)}</tr>
                    <tr><th scope="row">Impact</th>{qt.ladder.map((r, i, arr) => <td key={r.in} className="font-semibold">{fmt(slipBps(arr, i) / 100, 2)}%</td>)}</tr>
                  </tbody>
                </table>
              </div>
            ) : <p className="px-1 py-3 text-[12.5px] text-ink-3">{s || error ? "Quotes unavailable" : "Reading quotes…"}</p>}
          </section>
        ))}
      </div>

      {detail === "liquidity" && (
        <DetailSheet title="Uniswap Liquidity" subtitle="WETH / USDC on Unichain Sepolia" onClose={() => setDetail(undefined)} art={<div className="widget-art widget-art-liquidity" aria-hidden />}>
          <div className="panel p-2">
            <Row icon={brandIcon("usdc")} label="USDC in position" value={s ? fmt(s.unichain.lpUsdc) : "…"} />
            {lp && rangePosition && (
              <div className="rounded-lg bg-black/18 p-2">
                <div className="relative my-1.5 h-1.5 rounded-full bg-white/25" role="img" aria-label={`Current price ${fmt(lp.p, 0)} USDC per WETH, range ${fmt(lp.pa, 0)} to ${fmt(lp.pb, 0)}`}>
                  <div className="absolute inset-y-0 rounded-full bg-white/70" style={{ left: `${rangePosition(lp.pa)}%`, right: `${100 - rangePosition(lp.pb)}%` }} />
                  <div className="absolute top-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white" style={{ left: `${rangePosition(lp.p)}%` }} />
                </div>
                <p className="mt-2 text-center text-xs tnum">{fmt(lp.p, 0)} USDC / WETH</p>
              </div>
            )}
            <Row icon={brandIcon("ethereum")} label="WETH in position" value={s ? fmt(s.unichain.lpEth, 5) : "…"} />
            <Row icon={brandIcon("uniswap")} label="Position" value={s ? <ExtLink href={`https://sepolia.uniscan.xyz/token/0xB7F724d6dDDFd008eFf5cc2834edDE5F9eF0d075?a=${s.unichain.tokenId}`}>#{s.unichain.tokenId}</ExtLink> : "…"} />
            {lp && <><Row label="Lower bound" value={`${fmt(lp.pa, 0)} USDC / WETH`} /><Row label="Upper bound" value={`${fmt(lp.pb, 0)} USDC / WETH`} /></>}
          </div>
          <ExpertsFor listings={market?.listings ?? []} services={GOAL_SERVICES.lp} />
          <div className="mt-4 flex flex-wrap gap-2"><ButtonLink href="/app/agent?goal=lp" icon={Layers}>Review LP range</ButtonLink></div>
        </DetailSheet>
      )}
      {detail === "loan" && (
        <DetailSheet title="Morpho Blue Loan" subtitle="USDC debt on Unichain Sepolia" onClose={() => setDetail(undefined)} art={<div className="widget-art widget-art-vault" aria-hidden />}>
          <div className="panel p-2">
            <Row icon={brandIcon("usdc")} label="Debt" value={data?.loan ? `${fmt(data.loan.debtUsdc, 4)} USDC` : data ? "No loan" : "…"} />
            <Row icon={brandIcon("ethereum")} label="Collateral" value={data?.loan ? `${fmt(data.loan.collateralWeth, 4)} WETH` : "…"} />
            <Row icon={brandIcon("unichain")} label="Borrower" value={data?.loan ? <ExtLink href={`https://sepolia.uniscan.xyz/address/${data.loan.borrower}`}>{short(data.loan.borrower, 4)}</ExtLink> : "…"} />
            {data?.loan && <Row icon={brandIcon("morpho")} label="Market" value={<ExtLink href={`https://sepolia.uniscan.xyz/address/${data.loan.morpho}`}>{short(data.loan.morpho, 4)}</ExtLink>} />}
          </div>
          <ExpertsFor listings={market?.listings ?? []} services={GOAL_SERVICES.repay} />
          {data?.loan && <div className="mt-4 flex flex-wrap gap-2"><ButtonLink href="/app/agent?goal=repay" icon={brandIcon("morpho")}>Review repayment</ButtonLink></div>}
        </DetailSheet>
      )}
    </>
  );
}
