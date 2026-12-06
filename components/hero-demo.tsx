"use client";
// Hero mechanism: one purchase plays out. The fee sits held while nine checks tick, then the
// tera stamp lands. Every second loop the seller swaps its model and the stamp never lands.
import { useEffect, useState, useSyncExternalStore } from "react";
import { BadgeCheck, Ban, Bot, Hourglass, Pause, Play, Stamp, Store, XCircle } from "lucide-react";

const CHECKS = [
  "Harness quote signed", "Harness code measured", "Session bound to buyer", "Method hash matches ENS",
  "Model receipt signed", "Model matches ENS", "Listing active on ENS", "Verifier proof valid", "Intel TDX quote genuine",
];
const MOTION_QUERY = "(prefers-reduced-motion: reduce)";

function subscribeToMotionPreference(onChange: () => void) {
  const preference = window.matchMedia(MOTION_QUERY);
  preference.addEventListener("change", onChange);
  return () => preference.removeEventListener("change", onChange);
}

export function HeroDemo() {
  const [frame, setFrame] = useState(0);
  const [paused, setPaused] = useState(false);
  const reducedMotion = useSyncExternalStore(
    subscribeToMotionPreference,
    () => window.matchMedia(MOTION_QUERY).matches,
    () => false,
  );

  useEffect(() => {
    if (paused || reducedMotion) return;
    const t = setInterval(() => setFrame((current) => (current + 1) % 34), 520);
    return () => clearInterval(t);
  }, [paused, reducedMotion]);

  const tick = reducedMotion ? 13 : frame % 17;
  const cheat = !reducedMotion && frame >= 17;
  const shown = Math.max(0, Math.min(9, tick - 2));
  const failAt = 5; // "Model matches ENS"
  const done = tick >= 12;
  const failed = cheat && shown > failAt;

  return (
    <section className="card flex min-w-0 flex-col p-4 sm:p-5">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-[17px] font-semibold">Purchase verification</h2>
          <p className="text-[13px] text-ink-3">Illustrated replay of a testnet purchase</p>
        </div>
        {!reducedMotion && (
          <button type="button" className="grid size-9 place-items-center rounded-full border border-line-soft text-ink-2 hover:border-line" onClick={() => setPaused(!paused)} aria-label={paused ? "Play replay" : "Pause replay"}>
            {paused ? <Play size={15} aria-hidden /> : <Pause size={15} aria-hidden />}
          </button>
        )}
      </div>
      <div className="flex flex-1 flex-col">
        <div className="panel flex items-center gap-3 px-3 py-2.5">
          <Bot size={18} className="shrink-0 text-blue" aria-hidden />
          <p className="text-[14px] font-semibold">How much USDC must I cut to stay under 250 if ETH jumps 20%?</p>
        </div>
        <div className="my-2 flex flex-wrap items-center gap-x-2 gap-y-1 px-1 py-1.5">
          <Store size={17} className="shrink-0 text-ink-3" aria-hidden />
          <p className="text-[13px] font-medium">{cheat ? "stress-b.teraan.eth" : "stress-a.teraan.eth"}</p>
          <span className="ml-auto whitespace-nowrap text-[13px] text-ink-2 tnum">{cheat ? "0.6" : "0.3"} HBAR</span>
        </div>
        <ul className="panel mb-3 grid grid-cols-2 gap-1 p-2 sm:grid-cols-3">
          {CHECKS.map((c, i) => {
            const visible = i < shown;
            const bad = cheat && i === failAt;
            return (
              <li key={c} className="flex min-w-0 items-center gap-1.5 px-1 py-1.5">
                {visible ? (bad ? <XCircle size={15} className="shrink-0 text-red" aria-hidden /> : <BadgeCheck size={15} className="shrink-0 text-blue" aria-hidden />) : <Hourglass size={15} className="shrink-0 text-ink-3" aria-hidden />}
                <span className={`text-[12px] leading-snug ${bad && visible ? "font-semibold text-red" : visible ? "text-ink" : "text-ink-3"}`}>{c}<span className="sr-only">{visible ? (bad ? ", failed" : ", passed") : ", pending"}</span></span>
              </li>
            );
          })}
        </ul>
        <div className="proof-verdict order-first mb-3 flex min-h-[66px] items-center gap-3 p-3 sm:order-none sm:mt-auto sm:mb-0" data-refused={failed || undefined}>
          <span className={`grid size-9 shrink-0 place-items-center rounded-full border border-current ${failed ? "text-red" : "text-blue"} ${done && !failed ? "anim-stamp" : ""}`}>
            {failed ? <Ban size={18} aria-hidden /> : done ? <Stamp size={18} aria-hidden /> : <Hourglass size={17} aria-hidden />}
          </span>
          <div aria-live="polite">
            <p className="text-[14px] font-semibold">{failed ? "Payment refused" : done ? "Payment settled" : "Payment held"}</p>
            <p className="text-[12px] text-ink-2">{failed ? "The seller answered with a different model." : done ? "All nine proof checks passed." : "The fee waits for verification."}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
