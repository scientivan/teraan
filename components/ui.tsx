// Small UI primitives shared by the app pages. Scale follows the app sizing rules:
// card titles 15-17px, body 13-14px, controls 38px.
import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Explain } from "./explain";
export { Explain };

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`card p-2 flex flex-col ${className}`}>{children}</section>;
}

// Card body: inner panel with real UI, then a bold title and one or two lines.
export function CardHead({ icon: Icon, title, text, right }: { icon?: LucideIcon; title: string; text?: ReactNode; right?: ReactNode }) {
  return (
    <div className="flex items-start gap-3 px-3 pt-3 pb-2">
      {Icon && <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg bg-blue-soft text-blue"><Icon size={17} strokeWidth={2.2} aria-hidden /></span>}
      <div className="min-w-0 flex-1">
        <h2 className="text-[16px] font-bold leading-snug text-ink">{title}</h2>
        {text && <p className="mt-0.5 text-[13.5px] leading-relaxed text-ink-2">{text}</p>}
      </div>
      {right}
    </div>
  );
}

export function Row({ icon: Icon, label, value, hint }: { icon?: LucideIcon; label: string; value: ReactNode; hint?: ReactNode }) {
  return (
    <div className="flex items-center gap-3 border-b border-line-soft px-3 py-2.5 last:border-0">
      {Icon && <Icon size={16} className="shrink-0 text-ink-3" aria-hidden />}
      <span className="text-[13.5px] text-ink-2">{label}</span>
      <span className="ml-auto text-right text-[13.5px] font-semibold text-ink tnum">{value}</span>
      {hint}
    </div>
  );
}

type Tone = "blue" | "ink" | "red" | "amber" | "plain";
const tones: Record<Tone, string> = {
  blue: "bg-blue-soft text-blue-ink border-blue/30",
  ink: "bg-ink text-paper border-ink",
  red: "bg-red-soft text-red border-red/30",
  amber: "bg-amber-soft text-amber border-amber/30",
  plain: "bg-card text-ink-2 border-line",
};
export function Chip({ children, tone = "plain", icon: Icon, title }: { children: ReactNode; tone?: Tone; icon?: LucideIcon; title?: string }) {
  return (
    <span title={title} className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[12.5px] font-semibold ${tones[tone]}`}>
      {Icon && <Icon size={13} strokeWidth={2.4} aria-hidden />}
      {children}
    </span>
  );
}

export function Button({ children, onClick, disabled, kind = "primary", icon: Icon, type = "button" }: { children: ReactNode; onClick?: () => void; disabled?: boolean; kind?: "primary" | "ghost"; icon?: LucideIcon; type?: "button" | "submit" }) {
  const base = "inline-flex h-[38px] items-center justify-center gap-2 rounded-[10px] px-4 text-[14px] font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50";
  const k = kind === "primary" ? "bg-blue text-white hover:bg-blue-hover" : "border border-line bg-card text-ink hover:border-ink-3";
  return <button type={type} onClick={onClick} disabled={disabled} className={`${base} ${k}`}>{Icon && <Icon size={16} aria-hidden />}{children}</button>;
}

export function ButtonLink({ href, children, icon: Icon, kind = "primary" }: { href: string; children: ReactNode; icon?: LucideIcon; kind?: "primary" | "ghost" }) {
  const base = "inline-flex h-[38px] items-center justify-center gap-2 rounded-[10px] px-4 text-[14px] font-semibold transition-colors";
  const k = kind === "primary" ? "bg-blue text-white hover:bg-blue-hover" : "border border-line bg-card text-ink hover:border-ink-3";
  return <Link href={href} className={`${base} ${k}`}>{Icon && <Icon size={16} aria-hidden />}{children}</Link>;
}

export function ExtLink({ href, children }: { href: string; children: ReactNode }) {
  return <a href={href} target="_blank" rel="noreferrer" className="font-semibold text-blue-ink underline decoration-blue/40 hover:decoration-blue">{children}</a>;
}

// Note card for disclaimers: icon chip and a bold first line, inside a card, never floating.
export function Note({ icon: Icon, title, children, tone = "blue" }: { icon: LucideIcon; title: string; children: ReactNode; tone?: "blue" | "amber" }) {
  const t = tone === "blue" ? "bg-blue-soft text-blue" : "bg-amber-soft text-amber";
  return (
    <div className="panel flex gap-3 p-3">
      <span className={`grid size-7 shrink-0 place-items-center rounded-lg ${t}`}><Icon size={15} aria-hidden /></span>
      <div className="text-[13px] leading-relaxed text-ink-2"><p className="font-bold text-ink">{title}</p>{children}</div>
    </div>
  );
}

export function PageHead({ title, text, right }: { title: string; text: string; right?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end gap-x-5 gap-y-3 px-1">
      <div className="min-w-0 grow">
        <h1 className="text-[28px] font-semibold leading-tight tracking-tight text-ink">{title}</h1>
        <p className="mt-1 text-[14px] text-ink-2">{text}</p>
      </div>
      {right}
    </div>
  );
}

export const fmt = (n: number, d = 2) => n.toLocaleString("en-US", { maximumFractionDigits: d, minimumFractionDigits: d });
export const short = (s: string, n = 6) => (s.length > n * 2 + 1 ? `${s.slice(0, n + 2)}…${s.slice(-n)}` : s);
