import type { Mandate } from "./types";

// Demo mandate. Units are testnet USDC units (1 USDC = 1 unit on both chains).
export const DEFAULT_MANDATE: Mandate = {
  id: "demo-treasury", revision: 1,
  goal: { asset: "USDC", maxUnits: 250, horizonHours: 24, stressShocksPct: [-20, -10, 10, 20], requiredScenarios: ["fixed_shock"], scope: "all", onBreach: "plan" },
  limits: { maxSellUnits: 150, maxSlippageBps: 100, sizeToleranceUnits: 3, allowedActions: ["uni_decrease_lp", "uni_swap", "saucer_swap"], quoteMaxAgeSec: 600, decisionDeadlineSec: 180 },
  serviceBudget: { perCallHbar: 1, perSessionHbar: 1.5 },
};
