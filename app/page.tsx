import Link from "next/link";
import {
  ArrowRight, BadgeCheck, Ban, Bot, Calculator, FileLock2, Fingerprint, Code2, FlaskConical, KeyRound,
  Lock, ScrollText, ShieldCheck, Stamp, Waves, Wallet,
} from "lucide-react";
import { BrandMark, brandIcon } from "@/components/brand";
import { HeroDemo } from "@/components/hero-demo";
import { LandingRail } from "@/components/landing-rail";
import { LiveMarket } from "@/components/live-market";
import { ButtonLink, Card, CardHead } from "@/components/ui";

const STEPS = [
  { icon: Calculator, title: "The Agent Tries Public Data First", text: "It reads balances, the Uniswap position, and quotes on both chains, then works out a plan for the best and worst case. If both cases lead to the same action, it buys nothing.", ui: <div className="flex flex-wrap gap-2"><span className="rounded-lg bg-card px-3 py-2 text-[14px] font-semibold">If 203 units, hold</span><span className="rounded-lg bg-card px-3 py-2 text-[14px] font-semibold">If 419 units, sell 88</span></div> },
  { icon: brandIcon("ens"), title: "Find a Seller on ENS", text: "Each offer is an ENS name with its price, model, method hash, and a verifier signature. The cheapest offer that is verified and covers the question wins.", ui: <div className="flex flex-wrap gap-2"><span className="rounded-lg bg-card px-3 py-2 text-[14px] font-bold">stress-a.teraan.eth</span><span className="rounded-lg bg-blue-soft px-3 py-2 text-[14px] font-semibold text-blue-ink">0.3 HBAR, verified</span></div> },
  { icon: FileLock2, title: "The Method Runs Sealed", text: "The buyer encrypts its input to the harness. The seller's code runs in a sandbox with no network, and only the buyer can read the result.", ui: <div className="flex flex-wrap gap-2"><span className="inline-flex items-center gap-2 rounded-lg bg-card px-3 py-2 text-[14px] font-semibold"><Lock size={15} className="text-blue" aria-hidden />input encrypted</span><span className="inline-flex items-center gap-2 rounded-lg bg-card px-3 py-2 text-[14px] font-semibold"><Fingerprint size={15} className="text-blue" aria-hidden />method 0x256e…b8b0</span></div> },
  { icon: Stamp, title: "Payment Waits for Proof", text: "The buyer signs an x402 payment on Hedera. The server settles it only after every check passes, including that the model and code match what ENS promised.", ui: <div className="flex flex-wrap gap-2"><span className="inline-flex items-center gap-2 rounded-lg bg-card px-3 py-2 text-[14px] font-semibold"><BadgeCheck size={15} className="text-blue" aria-hidden />9 of 9 checks</span><span className="rounded-lg bg-blue px-3 py-2 text-[14px] font-bold text-white">settled</span></div> },
  { icon: Wallet, title: "Approve the Trades", text: "Uniswap goes first. The agent re-reads both chains, sizes the SaucerSwap trade again, and writes each verdict to a public Hedera topic.", ui: <div className="flex flex-wrap gap-2"><span className="inline-flex items-center gap-2 rounded-lg bg-card px-3 py-2 text-[14px] font-semibold"><BrandMark id="uniswap" size={17} />Uniswap 48 units</span><span className="inline-flex items-center gap-2 rounded-lg bg-card px-3 py-2 text-[14px] font-semibold"><BrandMark id="saucerswap" size={17} />SaucerSwap 14 units</span></div> },
];

const PARTNERS = [
  { icon: brandIcon("hedera"), name: "Hedera", role: "Pays and records", text: "x402 fees settle on Hedera only after proof. SaucerSwap executes the Hedera side of the plan. Every verdict lands on a public HCS topic." },
  { icon: brandIcon("ens"), name: "ENS", role: "Names and vouches", text: "Each offer is a subname with ENSIP-26 records. ENSv2 roles let sellers edit prices while only the verifier can mark an offer verified." },
  { icon: brandIcon("uniswap"), name: "Uniswap", role: "Measures and trades", text: "The agent reads the v3 position, quotes several sizes on Unichain, then removes liquidity and swaps with a minimum output." },
];

export default function Home() {
  return (
    <div id="home" className="glass-window">
      <header className="workspace-header">
        <Link href="/" className="brand">
          <span className="brand-mark"><Stamp size={20} aria-hidden /></span>
          <span className="brand-text"><span className="block text-[17px] font-semibold leading-tight">Teraan</span><span className="block text-[12px] font-medium text-ink-3">Verifiable expertise for agents</span></span>
        </Link>
        <LandingRail />
        <Link href="/app" className="inline-flex h-11 shrink-0 items-center gap-2 rounded-full bg-blue px-5 text-[14px] font-semibold text-white shadow-[0_8px_20px_-8px_#2f5be6cc] hover:bg-blue-hover">Open the app<ArrowRight size={16} aria-hidden /></Link>
      </header>

      <main className="workspace-content">
        <section className="grid items-stretch gap-3 lg:grid-cols-[.9fr_1.15fr]">
          <div className="glass-tile landing-intro flex flex-col justify-center py-6 md:p-7">
            <h1 className="text-balance text-[34px] font-semibold leading-[1.07] tracking-[-0.04em] sm:text-[52px]">Verifiable Expertise for AI Agents</h1>
            <p className="mt-4 max-w-[43ch] text-[16px] leading-relaxed text-ink-2 sm:mt-5 sm:text-[17px]">Teraan means <em>tanda tera</em>, a seal of accuracy. Agents buy DeFi expertise and verify the method and model before paying. The seller’s method and the buyer’s input stay private.</p>
            <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 sm:mt-6">
              <Link href="/app/market" className="inline-flex min-h-11 items-center gap-2 rounded-full bg-blue px-4 text-[14px] font-semibold text-white hover:bg-blue-hover">Explore the market<ArrowRight size={17} aria-hidden /></Link>
              <a href="#how" className="inline-flex min-h-11 items-center text-[14px] font-semibold underline decoration-line underline-offset-4 hover:decoration-ink sm:rounded-full sm:border sm:border-line sm:bg-card sm:px-4 sm:no-underline sm:hover:border-ink-3">See one purchase</a>
            </div>
          </div>
          <HeroDemo />
        </section>

        <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: ShieldCheck, title: "Exposure Analysis" },
            { icon: Calculator, title: "Exit Planning" },
            { icon: Waves, title: "Liquidity Range Advice" },
            { icon: Wallet, title: "Debt Repayment Planning" },
          ].map(({ icon: Icon, title }) => (
            <Link key={title} href="/app/market" className="panel flex min-h-12 items-center gap-3 px-3 text-[13px] font-medium hover:border-line">
              <Icon size={17} className="shrink-0 text-blue" aria-hidden />{title}
              <ArrowRight size={15} className="ml-auto shrink-0 text-ink-3" aria-hidden />
            </Link>
          ))}
        </div>

        <section id="how" className="scroll-mt-24 pt-10">
          <div className="card mb-5 p-7 md:p-9">
            <h2 className="text-[34px] font-extrabold tracking-[-0.03em] md:text-[44px]">One Purchase, Start to Stamp</h2>
            <p className="mt-2 max-w-[60ch] text-[18px] text-ink-2">A treasury agent keeps its stablecoins under a cap across Hedera and a Uniswap position, and buys an answer only when that answer could change what it does.</p>
          </div>
          <div className="relative grid gap-4 pl-10 md:pl-14">
            <div className="reveal-line absolute bottom-6 left-[19px] top-6 w-[3px] rounded bg-blue md:left-[27px]" aria-hidden />
            {STEPS.map((s, i) => (
              <div key={s.title} className="reveal-step relative">
                <span className="absolute -left-10 top-6 grid size-10 place-items-center rounded-full border-[3px] border-paper bg-blue text-white md:-left-14 md:size-14"><s.icon size={20} aria-hidden /></span>
                <div className="card grid gap-4 p-2 md:grid-cols-[1fr_1.1fr]">
                  <div className="panel flex min-w-0 items-center p-3 sm:p-5">{s.ui}</div>
                  <div className="flex flex-col justify-center p-4">
                    <h3 className="text-[24px] font-bold tracking-tight">{s.title}</h3>
                    <p className="mt-1.5 text-[17px] leading-relaxed text-ink-2">{s.text}</p>
                    <span className="sr-only">Step {i + 1} of {STEPS.length}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section id="market" className="scroll-mt-24 grid gap-4 pt-10 lg:grid-cols-[1fr_1.4fr]">
          <div className="card flex flex-col justify-center p-7 md:p-9">
            <h2 className="text-[34px] font-extrabold tracking-[-0.03em] md:text-[40px]">A Market That Lives in ENS</h2>
            <p className="mt-2 text-[18px] text-ink-2">Sellers publish offers as ENS names. Agents resolve them at decision time, so a price change or a revoked offer is seen at once.</p>
            <div className="mt-5 grid gap-2">
              <div className="panel flex items-center gap-3 p-3"><KeyRound size={18} className="text-blue" aria-hidden /><p className="text-[15px]"><b>Sellers</b> write price, model, and method hash.</p></div>
              <div className="panel flex items-center gap-3 p-3"><BadgeCheck size={18} className="text-blue" aria-hidden /><p className="text-[15px]"><b>Only the verifier</b> can write the verified status.</p></div>
            </div>
          </div>
          <LiveMarket />
        </section>

        <section id="cheat" className="scroll-mt-24 grid gap-4 pt-10 lg:grid-cols-2">
          <div className="card p-2">
            <div className="panel p-4">
              {["Method hash matches ENS", "Model receipt signed"].map((c) => <p key={c} className="flex items-center gap-2 py-1.5 text-[15px] font-semibold"><BadgeCheck size={17} className="text-blue" aria-hidden />{c}</p>)}
              <p className="flex flex-wrap items-center gap-2 rounded-lg bg-red-soft px-2 py-2 text-[15px] font-bold text-red"><Ban size={17} aria-hidden />Model matches ENS<span className="ml-auto font-semibold">answered by gemini-3.1-flash-lite, promised gemini-3.6-flash</span></p>
              <p className="flex items-center gap-2 py-1.5 text-[15px] font-semibold"><ScrollText size={17} className="text-ink-3" aria-hidden />Public log entry 15 says purchase rejected</p>
            </div>
            <div className="p-4">
              <h3 className="text-[24px] font-bold tracking-tight">The Cheaper Model Never Got Paid</h3>
              <p className="mt-1 text-[17px] text-ink-2">On testnet we made seller B answer with a cheaper model than it listed. The check failed, the signed payment was never submitted, and the agent fell back to a cautious plan.</p>
            </div>
          </div>
          <div className="card flex flex-col justify-center p-7 md:p-9">
            <h2 className="text-[34px] font-extrabold tracking-[-0.03em] md:text-[40px]">When a Seller Cheats</h2>
            <p className="mt-2 text-[18px] text-ink-2">Agents cannot read a seller’s code, so they need a reason to trust the answer. Teraan ties the fee to proof, which makes swapping in a cheaper model or a different method unprofitable.</p>
            <div className="mt-5 panel flex gap-3 p-3"><Lock size={18} className="mt-0.5 shrink-0 text-amber" aria-hidden /><p className="text-[15px] text-ink-2"><b className="text-ink">The check runs on Intel TDX hardware.</b> The seller code, the model call, and the payment settle inside a Phala confidential VM. Gemini does not sign its answers, so the model receipt comes from that VM.</p></div>
          </div>
        </section>

        <section id="evaluation" className="scroll-mt-24 pt-10">
          <Card>
            <CardHead icon={FlaskConical} title="How We Tested" text="Four buying approaches faced the same 40 historical price episodes. See how often each crossed the USDC limit, sold more than needed, and what it cost including expert fees." />
            <div className="px-3 pb-3"><ButtonLink href="/app/eval" kind="ghost">See replay results</ButtonLink></div>
          </Card>
        </section>

        <section id="partners" className="scroll-mt-24 pt-10">
          <div className="grid gap-4 md:grid-cols-3">
            {PARTNERS.map((p) => (
              <div key={p.name} className="card flex flex-col p-2">
                <div className="panel flex items-center gap-3 p-4">
                  <span className="grid size-11 place-items-center rounded-full bg-blue text-white"><p.icon size={22} aria-hidden /></span>
                  <span className="flex flex-col"><span className="text-[22px] font-extrabold leading-tight">{p.name}</span><span className="text-[14px] font-semibold text-ink-2">{p.role}</span></span>
                
                </div>
                <p className="p-4 text-[17px] leading-relaxed text-ink-2">{p.text}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="pt-10 pb-6">
          <div className="card flex flex-wrap items-center gap-6 p-7 md:p-10">
            <span className="grid size-16 place-items-center rounded-2xl bg-blue text-white"><Bot size={30} aria-hidden /></span>
            <div className="min-w-0 flex-1">
              <h2 className="text-[30px] font-extrabold tracking-[-0.03em] md:text-[38px]">Watch the Agent Decide</h2>
              <p className="mt-1 text-[17px] text-ink-2">Everything runs on testnets. Hedera testnet, Unichain Sepolia, and ENS on Sepolia, with links to every transaction.</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href="/app" className="inline-flex h-[48px] items-center gap-2 rounded-full bg-blue px-5 text-[16px] font-semibold text-white hover:bg-blue-hover">Open the app<ArrowRight size={18} aria-hidden /></Link>
              <a href="https://github.com/scientivan/teraan" className="inline-flex h-[48px] items-center gap-2 rounded-full border border-line bg-card px-5 text-[16px] font-semibold hover:border-ink-3"><Code2 size={18} aria-hidden />Source</a>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
