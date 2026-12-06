// One-line journey for a role: each step with a check once real state says it is done, and the
// next open step as the single call to action.
import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";

export function FlowGuide({ title, steps }: { title: string; steps: { label: string; done: boolean; href?: string }[] }) {
  const next = steps.find((s) => !s.done);
  return (
    <nav aria-label={title} className="glass-tile flow-guide">
      <span className="text-[13px] font-semibold text-ink-2">{title}</span>
      <ol>
        {steps.map(({ label, done }, i) => (
          <li key={label} data-done={done || undefined} aria-current={next?.label === label ? "step" : undefined}>
            <span className="flow-dot" aria-hidden>{done ? <Check size={12} strokeWidth={3} /> : i + 1}</span>
            <span>{label}</span>
            {done && <span className="sr-only">, done</span>}
          </li>
        ))}
      </ol>
      {next?.href
        ? <Link href={next.href} className="flow-guide-cta">{next.label}<ArrowRight size={14} aria-hidden /></Link>
        : !next && <span className="flow-guide-cta" data-done>All steps done</span>}
    </nav>
  );
}
