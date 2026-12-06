"use client";

import { Check, Lock } from "lucide-react";
import { useEffect, useRef } from "react";

export function FlowSteps({ label, steps, current, onSelect }: {
  label: string;
  steps: { title: string; done?: boolean; locked?: string }[];
  current: number;
  onSelect: (step: number) => void;
}) {
  return (
    <nav aria-label={label} className="glass-tile p-2">
      <ol className="grid auto-cols-[minmax(13rem,70%)] grid-flow-col gap-2 overflow-x-auto p-1 sm:auto-cols-auto sm:grid-flow-row sm:grid-cols-2 xl:grid-flow-col xl:auto-cols-fr">
        {steps.map(({ title, done, locked }, i) => {
          const active = i + 1 === current;
          return (
            <li key={title} className="panel min-w-0">
              <button type="button" aria-current={active ? "step" : undefined} aria-disabled={!!locked || active}
                onClick={() => { if (!locked && !active) onSelect(i + 1); }}
                className={`flex min-h-11 w-full items-center gap-2 rounded-xl p-2 text-left text-[13px] font-semibold ${active ? "bg-blue-soft text-blue-ink" : locked ? "text-ink-3" : "hover:bg-white/10"}`}>
                <span aria-hidden className="grid size-6 shrink-0 place-items-center rounded-full bg-white/10">{i + 1}</span>
                <span><span className="sr-only">{`Step ${i + 1}. `}</span>{title}</span>
                {locked ? <Lock size={14} className="ml-auto shrink-0" aria-hidden /> : done ? <Check size={16} className="ml-auto shrink-0 text-green-ink" aria-label="Complete" /> : null}
              </button>
              {locked && <p className="px-2 pb-2 text-xs text-ink-3">{locked}</p>}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export function FlowStepHeading({ step, title, text }: { step: number; title: string; text?: string }) {
  const heading = useRef<HTMLHeadingElement>(null);
  const previous = useRef(step);
  useEffect(() => {
    if (previous.current !== step) heading.current?.focus();
    previous.current = step;
  }, [step]);

  return (
    <div className="glass-tile">
      <h2 ref={heading} tabIndex={-1} className="text-[18px] font-semibold">{title}</h2>
      {text && <p className="mt-1 text-sm text-ink-2">{text}</p>}
    </div>
  );
}
