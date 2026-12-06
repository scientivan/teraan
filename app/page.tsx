import Link from "next/link";
import {
  ArrowRight, BadgeCheck, Ban, Bot, Calculator, FileLock2, Fingerprint, Code2, Globe, KeyRound, Landmark,
  Lock, ScrollText, Stamp, Store, Waves, Wallet,
} from "lucide-react";
import { HeroDemo } from "@/components/hero-demo";
import { LiveMarket } from "@/components/live-market";

const STEPS = [
  { icon: Calculator, title: "The agent tries public data first", text: "It reads balances, the Uniswap position, and quotes on both chains, then works out a plan for the best and worst case. If both cases lead to the same action, it buys nothing.", ui: <div className="flex gap-2"><span className="rounded-lg bg-card px-3 py-2 text-[14px] font-semibold">If 203 units, hold</span><span className="rounded-lg bg-card px-3 py-2 text-[14px] font-semibold">If 419 units, sell 88</span></div> },
  { icon: Store, title: "It finds a seller on ENS", text: "Each offer is an ENS name with its price, model, method hash, and a verifier signature. The cheapest offer that is verified and covers the question wins.", ui: <div className="flex flex-wrap gap-2"><span className="rounded-lg bg-card px-3 py-2 text-[14px] font-bold">stress-a.teraan.eth</span><span className="rounded-lg bg-blue-soft px-3 py-2 text-[14px] font-semibold text-blue-ink">0.3 HBAR, verified</span></div> },
  { icon: FileLock2, title: "The method runs sealed", text: "The buyer encrypts its input to the harness. The seller's code runs in a sandbox with no network, and only the buyer can read the result.", ui: <div className="flex gap-2"><span className="inline-flex items-center gap-2 rounded-lg bg-card px-3 py-2 text-[14px] font-semibold"><Lock size={15} className="text-blue" aria-hidden />input encrypted</span><span className="inline-flex items-center gap-2 rounded-lg bg-card px-3 py-2 text-[14px] font-semibold"><Fingerprint size={15} className="text-blue" aria-hidden />method 0x256e…b8b0</span></div> },
  { icon: Stamp, title: "Payment waits for proof", text: "The buyer signs an x402 payment on Hedera. The server settles it only after every check passes, including that the model and code match what ENS promised.", ui: <div className="flex gap-2"><span className="inline-flex items-center gap-2 rounded-lg bg-card px-3 py-2 text-[14px] font-semibold"><BadgeCheck size={15} className="text-blue" aria-hidden />8 of 8 checks</span><span className="rounded-lg bg-blue px-3 py-2 text-[14px] font-bold text-white">settled</span></div> },
  { icon: Wallet, title: "You approve, then it trades in stages", text: "Uniswap goes first. The agent re-reads both chains, sizes the SaucerSwap trade again, and writes each verdict to a public Hedera topic.", ui: <div className="flex gap-2"><span className="inline-flex items-center gap-2 rounded-lg bg-card px-3 py-2 text-[14px] font-semibold"><Waves size={15} className="text-blue" aria-hidden />Uniswap 48 units</span><span className="inline-flex items-center gap-2 rounded-lg bg-card px-3 py-2 text-[14px] font-semibold"><Landmark size={15} className="text-blue" aria-hidden />SaucerSwap 14 units</span></div> },
];

const PARTNERS = [
  { icon: Landmark, name: "Hedera", role: "Pays and records", text: "x402 fees settle on Hedera only after proof. SaucerSwap executes the Hedera side of the plan. Every verdict lands on a public HCS topic." },
  { icon: Globe, name: "ENS", role: "Names and vouches", text: "Each offer is a subname with ENSIP-26 records. ENSv2 roles let sellers edit prices while only the verifier can mark an offer verified." },
  { icon: Waves, name: "Uniswap", role: "Measures and trades", text: "The agent reads the v3 position, quotes several sizes on Unichain, then removes liquidity and swaps with a minimum output." },
];

export default function Home() {
  return (
    <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-6 px-4 py-4 md:px-6">
      <header className="card sticky top-3 z-10 flex items-center gap-4 px-3 py-2">
        <Link href="/" className="flex items-center gap-2.5 px-1">
          <span className="grid size-9 place-items-center rounded-[10px] bg-blue text-white"><Stamp size={19} aria-hidden /></span>
          <span className="text-[19px] font-extrabold tracking-tight">Teraan</span>
        </Link>
        <nav aria-label="Sections" className="ml-4 hidden gap-1 md:flex">
          {[["#how", "How it works"], ["#market", "Market"], ["#cheat", "When a seller cheats"], ["#partners", "Partners"]].map(([h, l]) => <a key={h} href={h} className="rounded-lg px-3 py-2 text-[14.5px] font-semibold text-ink-2 hover:bg-paper hover:text-ink">{l}</a>)}
        </nav>
        <Link href="/app" className="ml-auto inline-flex h-[40px] items-center gap-2 rounded-[10px] bg-blue px-4 text-[15px] font-semibold text-white hover:bg-blue-ink">Open the app<ArrowRight size={16} aria-hidden /></Link>
      </header>

      <section className="grid items-stretch gap-6 pt-6 md:pt-14 lg:grid-cols-[1.05fr_1fr]">
        <div className="card flex h-full flex-col justify-center p-7 md:p-10">
          <h1 className="text-[44px] font-extrabold leading-[1.02] tracking-[-0.035em] md:text-[68px]">Agents buy answers. The fee waits for proof.</h1>
          <p className="mt-5 max-w-[34ch] text-[19px] font-medium leading-relaxed text-ink-2 md:text-[21px]">Teraan is a market where AI agents pay for expertise they can check. A seller gets paid only when the code and model that answered match what it promised.</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link href="/app" className="inline-flex h-[48px] items-center gap-2 rounded-xl bg-blue px-5 text-[16px] font-semibold text-white hover:bg-blue-ink">Run the DeFi agent<ArrowRight size={18} aria-hidden /></Link>
            <a href="#how" className="inline-flex h-[48px] items-center rounded-xl border border-line bg-card px-5 text-[16px] font-semibold hover:border-ink-3">See one purchase</a>
          </div>
        </div>
        <HeroDemo />
      </section>

      <section id="how" className="scroll-mt-24 pt-10">
        <div className="card mb-5 p-7 md:p-9">
          <h2 className="text-[34px] font-extrabold tracking-[-0.03em] md:text-[44px]">One purchase, start to stamp</h2>
          <p className="mt-2 max-w-[60ch] text-[18px] text-ink-2">DeFi risk is the first catalog. A treasury agent keeps its stablecoins under a cap across Hedera and a Uniswap position, and buys an answer only when that answer could change what it does.</p>
        </div>
        <div className="relative grid gap-4 pl-10 md:pl-14">
          <div className="reveal-line absolute bottom-6 left-[19px] top-6 w-[3px] rounded bg-blue md:left-[27px]" aria-hidden />
          {STEPS.map((s, i) => (
            <div key={s.title} className="reveal-step relative">
              <span className="absolute -left-10 top-6 grid size-10 place-items-center rounded-full border-[3px] border-paper bg-blue text-white md:-left-14 md:size-14"><s.icon size={20} aria-hidden /></span>
              <div className="card grid gap-4 p-2 md:grid-cols-[1fr_1.1fr]">
                <div className="panel flex items-center p-5">{s.ui}</div>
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
          <h2 className="text-[34px] font-extrabold tracking-[-0.03em] md:text-[40px]">A market that lives in ENS</h2>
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
            <h3 className="text-[24px] font-bold tracking-tight">The cheaper model never got paid</h3>
            <p className="mt-1 text-[17px] text-ink-2">On testnet we made seller B answer with a cheaper model than it listed. The check failed, the signed payment was never submitted, and the agent fell back to a cautious plan.</p>
          </div>
        </div>
        <div className="card flex flex-col justify-center p-7 md:p-9">
          <h2 className="text-[34px] font-extrabold tracking-[-0.03em] md:text-[40px]">When a seller cheats</h2>
          <p className="mt-2 text-[18px] text-ink-2">Agents cannot read a seller's code, so they need a reason to trust the answer. Teraan ties the fee to proof, which makes swapping in a cheaper model or a different method unprofitable.</p>
          <div className="mt-5 panel flex gap-3 p-3"><Lock size={18} className="mt-0.5 shrink-0 text-amber" aria-hidden /><p className="text-[15px] text-ink-2"><b className="text-ink">The check runs on Intel TDX hardware.</b> The seller code, the model call, and the payment settle inside a Phala confidential VM. Gemini does not sign its answers, so the model receipt comes from that VM.</p></div>
        </div>
      </section>

      <section id="partners" className="scroll-mt-24 pt-10">
        <div className="grid gap-4 md:grid-cols-3">
          {PARTNERS.map((p) => (
            <div key={p.name} className="card flex flex-col p-2">
              <div className="panel flex items-center gap-3 p-4">
                <span className="grid size-11 place-items-center rounded-xl bg-blue text-white"><p.icon size={22} aria-hidden /></span>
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
            <h2 className="text-[30px] font-extrabold tracking-[-0.03em] md:text-[38px]">Watch the agent decide</h2>
            <p className="mt-1 text-[17px] text-ink-2">Everything runs on testnets. Hedera testnet, Unichain Sepolia, and ENS on Sepolia, with links to every transaction.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/app" className="inline-flex h-[48px] items-center gap-2 rounded-xl bg-blue px-5 text-[16px] font-semibold text-white hover:bg-blue-ink">Open the app<ArrowRight size={18} aria-hidden /></Link>
            <a href="https://github.com/scientivan/teraan" className="inline-flex h-[48px] items-center gap-2 rounded-xl border border-line bg-card px-5 text-[16px] font-semibold hover:border-ink-3"><Code2 size={18} aria-hidden />Source</a>
          </div>
        </div>
      </section>
    </div>
  );
}
