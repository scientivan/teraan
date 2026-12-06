"use client";
// One dropdown for the whole app, replacing the browser's native select so it matches the glass:
// a pill trigger, a glass listbox with a description line per option, a check on the current one.
// Keyboard follows the WAI-ARIA listbox pattern: arrows move, Enter or Space picks, Escape closes,
// Home and End jump, typing a letter jumps to the next option starting with it.
import { type ReactNode, useEffect, useId, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";

export type SelectOption<T extends string> = { value: T; label: ReactNode; text?: string; hint?: string };

export function Select<T extends string>({ value, options, onChange, label, id, disabled, size = "md", className = "", placeholder = "Choose" }: {
  value: T;
  options: SelectOption<T>[];
  onChange: (value: T) => void;
  label: string; // accessible name; shown visually by the caller when needed
  id?: string;
  disabled?: boolean;
  size?: "sm" | "md";
  className?: string;
  placeholder?: string;
}) {
  const auto = useId();
  const triggerId = id ?? `sel-${auto}`;
  const listId = `${triggerId}-list`;
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const current = options.find((o) => o.value === value);

  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", close);
    list.current?.focus();
    return () => document.removeEventListener("pointerdown", close);
  }, [open]);

  useEffect(() => {
    if (open) list.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active, open]);

  const show = () => { if (disabled || !options.length) return; setActive(Math.max(0, options.findIndex((o) => o.value === value))); setOpen(true); };
  const pick = (i: number) => { const o = options[i]; if (o) onChange(o.value); setOpen(false); trigger.current?.focus(); };

  function onListKey(e: React.KeyboardEvent) {
    const last = options.length - 1;
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(last, a + 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(0, a - 1)); }
    else if (e.key === "Home") { e.preventDefault(); setActive(0); }
    else if (e.key === "End") { e.preventDefault(); setActive(last); }
    else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(active); }
    else if (e.key === "Escape" || e.key === "Tab") { setOpen(false); if (e.key === "Escape") trigger.current?.focus(); }
    else if (e.key.length === 1) {
      const k = e.key.toLowerCase();
      const text = (o: SelectOption<T>) => (typeof o.label === "string" ? o.label : o.value).toLowerCase();
      const next = options.findIndex((o, i) => i > active && text(o).startsWith(k));
      const wrap = next >= 0 ? next : options.findIndex((o) => text(o).startsWith(k));
      if (wrap >= 0) setActive(wrap);
    }
  }

  return (
    <div ref={root} className={`ui-select ${className}`} data-size={size}>
      <button ref={trigger} id={triggerId} type="button" className="ui-select-trigger" disabled={disabled}
        aria-haspopup="listbox" aria-expanded={open} aria-controls={open ? listId : undefined} aria-label={label}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={(e) => { if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) { e.preventDefault(); show(); } }}>
        <span className="min-w-0 truncate">{current?.label ?? placeholder}</span>
        <ChevronDown size={15} className="ui-select-chevron shrink-0" aria-hidden />
      </button>
      {open && (
        <ul ref={list} id={listId} role="listbox" tabIndex={-1} aria-labelledby={triggerId}
          aria-activedescendant={`${listId}-${active}`} className="ui-select-list glass-pop" onKeyDown={onListKey}>
          {options.map((o, i) => {
            const selected = o.value === value;
            return (
              <li key={o.value} id={`${listId}-${i}`} data-index={i} role="option" aria-selected={selected}
                data-active={i === active || undefined} className="ui-select-option"
                onPointerMove={() => setActive(i)} onClick={() => pick(i)}>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{o.label}</span>
                  {o.text && <span className="block text-[12px] font-medium text-ink-3">{o.text}</span>}
                </span>
                {o.hint && <span className="shrink-0 text-[12px] text-ink-3">{o.hint}</span>}
                <Check size={15} className={`shrink-0 ${selected ? "opacity-100" : "opacity-0"}`} aria-hidden />
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
