// Two demo presets used in the recorded video. Both keep every other mandate value.
// easy: the public upper bound stays under the cap, so the agent decides without buying.
// hard: the public bounds straddle the cap, so the agent buys a stress test before deciding.
// scripts/demo/reset.ts checks the wallet still produces both branches.
export const DEMO_PRESETS = {
  easy: { maxUnits: 350, label: "Demo, public data is enough", text: "Cap 350 units. The worst public estimate stays under it, so no answer is bought." },
  hard: { maxUnits: 230, label: "Demo, hard case", text: "Cap 230 units. Public data cannot tell if the cap breaks, so the agent buys a stress test." },
} as const;
