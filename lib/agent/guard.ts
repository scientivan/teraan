// Transaction guardrails. Every step must pass these before anything is signed.
import type { Mandate, Plan, Snapshot } from "./types";

export type GuardCheck = { id: string; ok: boolean; detail: string };

const ALLOWED_ACTIONS: Record<string, Mandate["limits"]["allowedActions"][number][]> = {
  remove_lp_and_swap: ["uni_decrease_lp", "uni_swap"],
  swap_usdc_hbar: ["saucer_swap"],
};

export function guardPlan(plan: Plan, m: Mandate, s: Snapshot, approval: { approvedRevision?: number; approvedAt?: string }, now = Date.now()): GuardCheck[] {
  const sold = plan.steps.reduce((a, x) => a + x.reduceUnits, 0);
  const ageSec = (now - Date.parse(s.takenAt)) / 1000;
  return [
    { id: "approved", ok: !!approval.approvedAt, detail: approval.approvedAt ? `approved at ${approval.approvedAt}` : "no user approval" },
    { id: "mandate_revision", ok: approval.approvedRevision === m.revision, detail: `approved revision ${approval.approvedRevision}, mandate revision ${m.revision}` },
    { id: "plan_feasible", ok: plan.feasible, detail: plan.reason ?? "all checks in plan passed" },
    { id: "actions_allowed", ok: plan.steps.every((x) => ALLOWED_ACTIONS[x.action]?.every((a) => m.limits.allowedActions.includes(a))), detail: plan.steps.map((x) => x.action).join(", ") || "no actions" },
    { id: "max_sell", ok: sold <= m.limits.maxSellUnits + 1e-9, detail: `sells ${sold.toFixed(2)} of max ${m.limits.maxSellUnits}` },
    { id: "min_out_set", ok: plan.steps.every((x) => (x.chain === "hedera" ? x.minOutHbar : x.minOutWeth) > 0), detail: "every swap has a minimum output" },
    { id: "quote_age", ok: ageSec <= m.limits.quoteMaxAgeSec, detail: `snapshot ${ageSec.toFixed(0)} s old, max ${m.limits.quoteMaxAgeSec} s` },
  ];
}
