// Options planned after the hackathon, shown greyed out and not clickable so users and judges see
// where each part of the product goes. Nothing here is wired to code yet.
import type { ReactNode } from "react";

export function LaterTag() {
  return <span className="rounded-full bg-white/10 px-2 py-0.5 text-[11px] font-semibold text-ink-2">Coming later</span>;
}

export function LaterStrip({ title, note, items, className = "" }: { title: string; note?: ReactNode; items: string[]; className?: string }) {
  return (
    <div className={`panel flex flex-col gap-2 px-3 py-2.5 ${className}`}>
      <p className="flex flex-wrap items-center gap-2 text-[13px] font-semibold">{title}<LaterTag /></p>
      <div className="flex flex-wrap gap-1.5">
        {items.map((x) => <span key={x} aria-disabled="true" className="later-pill">{x}</span>)}
      </div>
      {note && <p className="text-[12px] text-ink-2">{note}</p>}
    </div>
  );
}
