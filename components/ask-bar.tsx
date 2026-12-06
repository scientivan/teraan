"use client";
// The one input in the header. A wallet owner tells the agent what to protect and lands on the
// Agent page with the sentence filled in; an expert names a method and lands on the Sell wizard
// with the name filled in. The microphone appears only where the browser offers speech input.
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowUp, Mic } from "lucide-react";
import type { WorkspaceRole } from "./nav";

type Recognition = { lang: string; interimResults: boolean; start: () => void; stop: () => void; onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void; onend: () => void };
type RecognitionCtor = new () => Recognition;

const COPY: Record<WorkspaceRole, { placeholder: string; label: string; go: (v: string) => string }> = {
  buy: { placeholder: "Ask the agent to protect something…", label: "Tell the agent what to do", go: (v) => `/app/agent?ask=${encodeURIComponent(v)}` },
  sell: { placeholder: "Name a method to sell…", label: "Name a method to sell", go: (v) => `/app/sell?name=${encodeURIComponent(v)}` },
};

export function AskBar({ role }: { role: WorkspaceRole }) {
  const router = useRouter();
  const [value, setValue] = useState("");
  const [listening, setListening] = useState(false);
  const [Speech, setSpeech] = useState<RecognitionCtor>();
  const rec = useRef<Recognition>(null);
  const c = COPY[role];

  useEffect(() => {
    const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
    const ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    // Feature detection runs after mount so server and client render the same markup.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (ctor) setSpeech(() => ctor);
  }, []);

  function listen() {
    if (!Speech) return;
    if (listening) { rec.current?.stop(); return; }
    const r = new Speech();
    r.lang = "en-US";
    r.interimResults = false;
    r.onresult = (e) => setValue((v) => `${v} ${e.results[0][0].transcript}`.trim());
    r.onend = () => setListening(false);
    rec.current = r;
    setListening(true);
    r.start();
  }

  return (
    <form role="search" className="ask-bar" onSubmit={(e) => { e.preventDefault(); const v = value.trim(); if (!v) return; router.push(c.go(v)); setValue(""); }}>
      <span className="ask-orb" aria-hidden />
      <label className="sr-only" htmlFor="ask-bar">{c.label}</label>
      <input id="ask-bar" value={value} onChange={(e) => setValue(e.currentTarget.value)} placeholder={c.placeholder} autoComplete="off" maxLength={600} />
      {value.trim()
        ? <button type="submit" className="ask-btn ask-send" aria-label="Send"><ArrowUp size={16} strokeWidth={2.5} aria-hidden /></button>
        : Speech && <button type="button" className="ask-btn" data-on={listening || undefined} onClick={listen} aria-label={listening ? "Stop listening" : "Speak instead"} aria-pressed={listening}><Mic size={16} aria-hidden /></button>}
    </form>
  );
}
