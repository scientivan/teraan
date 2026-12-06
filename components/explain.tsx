"use client";
// Plain-language explanation of a term, shown on request (click or keyboard), so a user new to
// DeFi can start without knowing what LP, slippage, or a stress test means.
import { useState } from "react";
import { Info } from "lucide-react";

export function Explain({ term, children }: { term: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <span className="relative inline-flex align-middle">
      <button type="button" aria-expanded={open} aria-label={`What is ${term}?`} onClick={(e) => { e.preventDefault(); setOpen(!open); }} onBlur={() => setOpen(false)}
        className="ml-1 grid size-5 place-items-center rounded-full text-ink-3 hover:text-blue focus-visible:text-blue">
        <Info size={14} aria-hidden />
      </button>
      {open && (
        <span role="tooltip" className="absolute left-0 top-6 z-20 w-64 rounded-[10px] border border-line bg-card p-3 text-left text-[12.5px] font-medium leading-relaxed text-ink-2 shadow-[0_6px_18px_rgba(0,0,0,0.08)]">
          <span className="block font-bold text-ink">{term}</span>{children}
        </span>
      )}
    </span>
  );
}
