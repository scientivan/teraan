"use client";
// "Something else?" box under a list of choices. The user types what they want; the server says
// which supported choice fits, or that Teraan cannot do it yet and what is closest. Nothing is
// invented: an unsupported wish never becomes a fake option.
import { useState } from "react";
import { Loader2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui";

type Result = { match: string | null; closest: string | null; reason: string };

export function IdeaField({ kind, labels, placeholder, onUse }: {
  kind: "goal" | "category";
  labels: Record<string, string>;
  placeholder: string;
  onUse: (id: string, text: string) => void;
}) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState<Result | { error: string }>();
  const id = `idea-${kind}`;

  async function match() {
    setBusy(true);
    setRes(undefined);
    try {
      const r = await fetch("/api/goal/match", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text, kind }) });
      const j = await r.json();
      setRes(r.ok ? j : { error: j.error ?? "Could not check this right now." });
    } catch {
      setRes({ error: "Could not check this right now." });
    } finally {
      setBusy(false);
    }
  }

  const pick = res && "match" in res ? res.match ?? res.closest : null;
  return (
    <div className="panel mt-3 flex flex-col gap-2 p-3">
      <label htmlFor={id} className="text-[14px] font-semibold">Want something else? Describe it</label>
      <form className="flex flex-col gap-2 sm:flex-row" onSubmit={(e) => { e.preventDefault(); if (text.trim() && !busy) void match(); }}>
        <input id={id} value={text} onChange={(e) => { setText(e.target.value); setRes(undefined); }} placeholder={placeholder} maxLength={400}
          className="h-10 min-w-0 flex-1 rounded-[12px] border border-line bg-white/[.07] px-3 text-[14px] font-medium outline-none placeholder:text-ink-3 focus:border-[#8fa7ff]" />
        <Button type="submit" kind="ghost" icon={busy ? Loader2 : Sparkles} disabled={busy || !text.trim()}>{busy ? "Checking" : `Find a matching ${kind}`}</Button>
      </form>
      {res && (
        <div role="status" className="flex flex-wrap items-center gap-2 text-[13px]">
          {"error" in res ? <span className="text-red">{res.error}</span> : <>
            <span className="text-ink-2">{res.match ? <>This fits <b className="text-ink">{labels[res.match]}</b>. </> : <><b className="text-ink">Teraan cannot do this yet.</b> </>}{res.reason}</span>
            {pick && <button type="button" onClick={() => onUse(pick, text)} className="rounded-full bg-white/10 px-3 py-1 font-semibold hover:bg-white/20">{res.match ? "Use it" : `Use ${labels[pick]} instead`}</button>}
          </>}
        </div>
      )}
    </div>
  );
}
