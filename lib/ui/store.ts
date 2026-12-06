"use client";
// Browser-side session state. The mandate stays in this browser (private); decisions and
// executions are kept here so the Receipts page can list them.
import { useEffect, useState } from "react";
import type { Decision, Mandate } from "../agent/types";
import type { Execution } from "../agent/execute";
import { DEFAULT_MANDATE } from "../agent/defaults";

const K = { mandate: "teraan.mandate", runs: "teraan.runs" };
export type Run = { decision: Decision; mac: string; execution?: Execution; savedAt: string };

function read<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try { const v = localStorage.getItem(key); return v ? (JSON.parse(v) as T) : fallback; } catch { return fallback; }
}
function write(key: string, v: unknown) { localStorage.setItem(key, JSON.stringify(v)); window.dispatchEvent(new Event("teraan-store")); }

function useStored<T>(key: string, fallback: T): [T, (v: T) => void, boolean] {
  const [v, setV] = useState<T>(fallback);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const load = () => setV(read(key, fallback));
    load(); setReady(true);
    // "storage" fires when another tab changes the mandate, so a plan open in this tab sees the
    // new revision and can no longer be approved.
    window.addEventListener("teraan-store", load);
    window.addEventListener("storage", load);
    return () => { window.removeEventListener("teraan-store", load); window.removeEventListener("storage", load); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return [v, (nv: T) => { setV(nv); write(key, nv); }, ready];
}

export const useMandate = () => useStored<Mandate>(K.mandate, DEFAULT_MANDATE);
export const useRuns = () => useStored<Run[]>(K.runs, []);
export function saveRun(run: Run) {
  const runs = read<Run[]>(K.runs, []).filter((r) => r.decision.id !== run.decision.id);
  write(K.runs, [run, ...runs].slice(0, 20));
}
