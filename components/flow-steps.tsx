"use client";
// Vertical step rail for the guided pages (Agent, Sell a Method). Each step shows its number,
// its title, and either what the user already chose or why the step is not open yet, so the
// rail doubles as a running summary.
import { Check, Lock } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";

export type FlowStep = { title: string; done?: boolean; locked?: string; value?: ReactNode };

export function FlowSteps({ label, steps, current, onSelect, footer }: {
  label: string;
  steps: FlowStep[];
  current: number;
  onSelect: (step: number) => void;
  footer?: ReactNode;
}) {
  return (
    <nav aria-label={label} className="glass-tile flow-rail">
      <ol>
        {steps.map(({ title, done, locked, value }, i) => {
          const active = i + 1 === current;
          const state = active ? "active" : locked ? "locked" : done ? "done" : "open";
          return (
            <li key={title} data-state={state}>
              <button type="button" aria-current={active ? "step" : undefined} disabled={!!locked && !active}
                onClick={() => { if (!locked && !active) onSelect(i + 1); }}>
                <span className="flow-dot" aria-hidden>{locked && !active ? <Lock size={12} /> : done && !active ? <Check size={14} strokeWidth={3} /> : i + 1}</span>
                <span className="min-w-0 flex-1">
                  <span className="sr-only">{`Step ${i + 1}. `}</span>
                  <span className="block text-[14px] font-semibold leading-tight">{title}</span>
                  {(value || locked) && <span className="mt-0.5 block truncate text-[12.5px] font-medium text-ink-3">{locked && !active ? locked : value}</span>}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
      {footer && <div className="flow-rail-footer">{footer}</div>}
    </nav>
  );
}

// Title of the open step. Focus moves here when the step changes, for keyboard and screen readers.
export function FlowStepHeading({ step, total, title, text, icon }: { step: number; total: number; title: string; text?: ReactNode; icon?: ReactNode }) {
  const heading = useRef<HTMLHeadingElement>(null);
  const previous = useRef(step);
  useEffect(() => {
    if (previous.current !== step) heading.current?.focus();
    previous.current = step;
  }, [step]);

  return (
    <div className="flex items-start gap-3">
      {icon && <span className="grid size-10 shrink-0 place-items-center rounded-[12px] bg-white/10">{icon}</span>}
      <div className="min-w-0 flex-1">
        <h2 ref={heading} tabIndex={-1} className="text-[20px] font-semibold tracking-tight outline-none">{title}</h2>
        {text && <p className="mt-0.5 text-[13.5px] text-ink-2">{text}</p>}
      </div>
      <span className="shrink-0 rounded-full bg-white/10 px-2.5 py-1 text-[12px] font-semibold text-ink-2 tnum">{step} of {total}</span>
    </div>
  );
}
