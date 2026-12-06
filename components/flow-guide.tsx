import { Check, ChevronDown } from "lucide-react";

export function FlowGuide({ title, steps }: { title: string; steps: { label: string; done: boolean }[] }) {
  const complete = steps.filter((step) => step.done).length;
  return (
    <details className="glass-tile flow-guide role-disclosure">
      <summary>
        <span>{title}</span>
        <span className="ml-auto flex items-center gap-2 text-xs text-ink-2">{complete} of {steps.length} complete <ChevronDown size={16} aria-hidden /></span>
      </summary>
      <ol className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {steps.map(({ label, done }, i) => (
          <li key={label} className="glass-pop flex items-center gap-2 rounded-xl p-2 text-[13px]">
            <span className="grid size-6 shrink-0 place-items-center rounded-full bg-white/10 font-semibold">{i + 1}</span>
            <span>{label}</span>
            {done && <Check className="ml-auto shrink-0 text-green-ink" size={16} aria-label="Complete" />}
          </li>
        ))}
      </ol>
    </details>
  );
}
