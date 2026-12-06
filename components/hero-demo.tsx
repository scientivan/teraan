"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { BadgeCheck, Ban, Hourglass, Pause, Play, RotateCcw, Stamp, XCircle } from "lucide-react";

const CHECKS = [
  "Harness quote signed", "Harness code measured", "Session bound to buyer", "Method hash matches ENS",
  "Model receipt signed", "Model matches ENS", "Listing active on ENS", "Verifier proof valid", "Intel TDX quote genuine",
];
const MOTION_QUERY = "(prefers-reduced-motion: reduce)";
const MODEL_CHECK = 5;

function subscribeToMotionPreference(onChange: () => void) {
  const preference = window.matchMedia(MOTION_QUERY);
  preference.addEventListener("change", onChange);
  return () => preference.removeEventListener("change", onChange);
}

export function HeroDemo() {
  const [frame, setFrame] = useState(0);
  const [paused, setPaused] = useState(false);
  const [mismatch, setMismatch] = useState(false);
  const reducedMotion = useSyncExternalStore(
    subscribeToMotionPreference,
    () => window.matchMedia(MOTION_QUERY).matches,
    () => false,
  );
  const lastFrame = mismatch ? MODEL_CHECK + 2 : CHECKS.length + 2;
  const tick = reducedMotion ? lastFrame : frame;
  const done = tick >= lastFrame;
  const shown = Math.min(CHECKS.length, Math.max(0, tick - 1));
  const failed = mismatch && done;

  useEffect(() => {
    if (paused || reducedMotion || done) return;
    const interval = setInterval(() => setFrame((current) => current + 1), 410);
    return () => clearInterval(interval);
  }, [paused, reducedMotion, done]);

  function start(nextMismatch: boolean) {
    setMismatch(nextMismatch);
    setFrame(0);
    setPaused(false);
  }

  return (
    <section className="glass-tile proof-tile flex min-w-0 flex-col" aria-labelledby="purchase-demo-title">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 id="purchase-demo-title" className="text-[19px] font-semibold tracking-tight">Purchase Verification</h2>
          <p className="text-[13px] text-ink-3">Interactive illustration of a testnet purchase</p>
        </div>
        {!reducedMotion && (
          <button type="button" className="header-icon shrink-0" onClick={() => done ? start(mismatch) : setPaused((value) => !value)}
            aria-label={done ? "Replay purchase" : paused ? "Play replay" : "Pause replay"}>
            {done ? <RotateCcw size={16} aria-hidden /> : paused ? <Play size={15} aria-hidden /> : <Pause size={15} aria-hidden />}
          </button>
        )}
      </div>
      <div className="balance-tabs mt-3" role="group" aria-label="Purchase scenario">
        <button type="button" aria-pressed={!mismatch} onClick={() => start(false)}>Expected model</button>
        <button type="button" aria-pressed={mismatch} onClick={() => start(true)}>Model mismatch</button>
      </div>
      <div className="proof-story">
        <div className="widget-art widget-art-proof" aria-hidden />
        <div className="min-w-0">
          <p className="text-[14px] font-semibold">How much USDC must I cut to stay under 250 if ETH jumps 20%?</p>
          <p className="mt-1.5 flex flex-wrap gap-x-2 text-[12px] text-ink-3">
            <span>{mismatch ? "stress-b.teraan.eth" : "stress-a.teraan.eth"}</span>
            <span className="font-semibold text-ink-2 tnum">{mismatch ? "0.6" : "0.3"} HBAR</span>
          </p>
        </div>
      </div>
      <div className="proof-verdict mb-3 flex min-h-[66px] items-center gap-3 p-3" data-refused={failed || undefined}>
        <span className={`proof-verdict-icon ${failed ? "text-red" : "text-blue"} ${done && !failed ? "anim-stamp" : ""}`}>
          {failed ? <Ban size={23} aria-hidden /> : done ? <Stamp size={23} aria-hidden /> : <Hourglass size={20} aria-hidden />}
        </span>
        <div aria-live="polite">
          <p className="text-[14px] font-semibold">{failed ? "Payment refused" : done ? "Payment settled" : "Payment held"}</p>
          <p className="text-[12px] text-ink-2">{failed ? "The seller answered with a different model." : done ? "All nine proof checks passed." : "The fee waits for verification."}</p>
        </div>
      </div>
      <ul className="panel grid grid-cols-2 gap-1 p-2 sm:grid-cols-3">
        {CHECKS.map((check, index) => {
          const isFailed = failed && index === MODEL_CHECK;
          const skipped = failed && index > MODEL_CHECK;
          const checked = index < shown && !skipped;
          const Icon = isFailed ? XCircle : checked ? BadgeCheck : Hourglass;
          return (
            <li key={check} className="flex min-w-0 items-center gap-1.5 px-1 py-1.5">
              <Icon key={checked ? "checked" : "pending"} size={15} className={`shrink-0 ${checked ? "anim-tick" : ""} ${isFailed ? "text-red" : checked ? "text-blue" : "text-ink-3"}`} aria-hidden />
              <span className={`text-[12px] leading-snug ${isFailed ? "font-semibold text-red" : checked ? "text-ink" : "text-ink-3"}`}>
                {check}<span className="sr-only">{isFailed ? ", failed" : checked ? ", passed" : skipped ? ", skipped" : ", pending"}</span>
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
