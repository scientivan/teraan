"use client";
// Browser-side session state. The mandate stays in this browser (private); decisions and
// executions are kept here so the Receipts page can list them.
import { useMemo, useSyncExternalStore } from "react";
import type { Decision, Mandate } from "../agent/types";
import type { Execution } from "../agent/execute";
import { DEFAULT_MANDATE } from "../agent/defaults";

const K = { mandate: "teraan.mandate", runs: "teraan.runs", progress: "teraan.agent-progress" };
export type Run = { decision: Decision; mac: string; execution?: Execution; savedAt: string };

function read<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try { const v = localStorage.getItem(key); return v ? (JSON.parse(v) as T) : fallback; } catch { return fallback; }
}
function write(key: string, v: unknown) { localStorage.setItem(key, JSON.stringify(v)); window.dispatchEvent(new Event("teraan-store")); }

function subscribe(listener: () => void) {
  window.addEventListener("teraan-store", listener);
  window.addEventListener("storage", listener);
  return () => {
    window.removeEventListener("teraan-store", listener);
    window.removeEventListener("storage", listener);
  };
}

function useStored<T>(key: string, fallback: T): [T, (v: T) => void, boolean] {
  const raw = useSyncExternalStore(subscribe, () => {
    try { return localStorage.getItem(key); } catch { return null; }
  }, () => undefined);
  const value = useMemo(() => {
    try { return raw ? JSON.parse(raw) as T : fallback; } catch { return fallback; }
  }, [raw, fallback]);
  return [value, (next) => write(key, next), raw !== undefined];
}

export type AgentGoal = "exposure" | "lp" | "repay";
type AgentProgress = {
  goal?: AgentGoal;
  confirmation?: { goal: AgentGoal; revision: number };
  plan?: { goal: Exclude<AgentGoal, "exposure">; revision: number; complete: boolean };
};
const EMPTY_PROGRESS: AgentProgress = {};
export const useAgentProgress = () => useStored<AgentProgress>(K.progress, EMPTY_PROGRESS);
export function updateAgentProgress(changes: Partial<AgentProgress>) {
  write(K.progress, { ...read(K.progress, EMPTY_PROGRESS), ...changes });
}

export const useMandate = () => useStored<Mandate>(K.mandate, DEFAULT_MANDATE);
// Add or remove one of the owner's favored experts. The mandate changes, so it needs confirming
// again, and plans made under the old revision can no longer be approved.
export function togglePreferredExpert(name: string) {
  const m = read<Mandate>(K.mandate, DEFAULT_MANDATE);
  const list = m.serviceBudget.preferred ?? [];
  const preferred = list.includes(name) ? list.filter((n) => n !== name) : [...list, name];
  write(K.mandate, { ...m, serviceBudget: { ...m.serviceBudget, preferred }, revision: m.revision + 1, approvedAt: undefined });
}
export const useRuns = () => useStored<Run[]>(K.runs, []);
export function saveRun(run: Run) {
  const runs = read<Run[]>(K.runs, []).filter((r) => r.decision.id !== run.decision.id);
  write(K.runs, [run, ...runs].slice(0, 20));
}
