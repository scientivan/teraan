"use client";
// Hero mechanism: one purchase plays out. The fee sits held while nine checks tick, then the
// tera stamp lands. Every second loop the seller swaps its model and the stamp never lands.
import { useEffect, useState } from "react";
import { BadgeCheck, Ban, Bot, Hourglass, Stamp, Store, XCircle } from "lucide-react";

const CHECKS = [
  "Harness quote signed", "Harness code measured", "Session bound to buyer", "Method hash matches ENS",
  "Model receipt signed", "Model matches ENS", "Listing active on ENS", "Verifier proof valid", "Intel TDX quote genuine",
];

export function HeroDemo() {
  const [tick, setTick] = useState(0);
  const [loop, setLoop] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setTick(13); return; }
    const t = setInterval(() => setTick((x) => { if (x >= 16) { setLoop((l) => l + 1); return 0; } return x + 1; }), 520);
    return () => clearInterval(t);
  }, []);
  const cheat = loop % 2 === 1;
  const shown = Math.max(0, Math.min(9, tick - 2));
  const failAt = 5; // "Model matches ENS"
  const done = tick >= 12;
  const failed = cheat && shown > failAt;

  return (
    <div className="card flex h-full w-full flex-col p-2" aria-live="polite">
      <div className="panel flex flex-1 flex-col justify-center p-3">
        <div className="flex items-center gap-3 rounded-[10px] bg-card px-3 py-2.5">
          <Bot size={18} className="text-blue" aria-hidden />
          <p className="text-[14px] font-semibold">How much USDC must I cut to stay under 250 if ETH jumps 20%?</p>
        </div>
        <div className="mt-2 flex items-center gap-3 rounded-[10px] bg-card px-3 py-2.5">
          <Store size={18} className="text-ink-3" aria-hidden />
          <p className="text-[14px] font-semibold">{cheat ? "stress-b.teraan.eth" : "stress-a.teraan.eth"}</p>
          <span className="ml-auto rounded-full border border-line px-2.5 py-0.5 text-[12.5px] font-semibold tnum">{cheat ? "0.6" : "0.3"} HBAR held</span>
        </div>
        <div className="relative mt-2 grid grid-cols-1 gap-1 rounded-[10px] bg-card p-2 sm:grid-cols-3">
          {CHECKS.map((c, i) => {
            const visible = i < shown;
            const bad = cheat && i === failAt;
            return (
              <div key={c} className={`flex items-center gap-2 rounded-lg px-2 py-1.5 transition-opacity duration-300 ${visible ? "opacity-100" : "opacity-30"}`}>
                {visible ? (bad ? <XCircle size={16} className="text-red" aria-hidden /> : <BadgeCheck size={16} className="text-blue" aria-hidden />) : <Hourglass size={16} className="text-ink-3" aria-hidden />}
                <span className={`text-[13.5px] ${bad && visible ? "font-bold text-red" : "font-semibold"}`}>{c}</span>
              </div>
            );
          })}
          {done && (
            failed ? (
              <div className="absolute -bottom-3 right-3 grid size-28 place-items-center rounded-full border-[3px] border-dashed border-red bg-card text-red shadow-sm">
                <span className="flex flex-col items-center text-center leading-tight"><Ban size={24} aria-hidden /><b className="text-[12px] uppercase tracking-wide">No fee</b><span className="text-[11.5px] font-bold">model swapped</span></span>
              </div>
            ) : (
              <div className="anim-stamp absolute -bottom-3 right-3 grid size-28 place-items-center rounded-full border-[3px] border-blue bg-card text-blue shadow-sm">
                <span className="flex flex-col items-center text-center leading-tight"><Stamp size={24} aria-hidden /><b className="text-[12px] uppercase tracking-wide">Settled</b><span className="text-[11.5px] font-bold tnum">0.3 HBAR</span></span>
              </div>
            )
          )}
        </div>
      </div>
      <div className="px-3 pb-2 pt-3">
        <p className="text-[16px] font-bold">{failed && done ? "The seller swapped its model. Payment never moved." : done ? "Every check passed. Payment settled on Hedera." : "Payment waits while the proof is checked."}</p>
        <p className="mt-0.5 flex flex-wrap items-center gap-2 text-[13.5px] text-ink-2"><span className="rounded-full border border-line px-2 py-0.5 text-[12px] font-bold text-ink">Illustration</span>An animated replay of a real testnet purchase, not a live run.</p>
      </div>
    </div>
  );
}
