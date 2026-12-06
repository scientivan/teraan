// Shared agent types. Units: 1 USDC = 1 exposure unit on both chains (testnet tokens differ by
// issuer; see HEDERA.md). Prices in USDC per WETH. Fees in HBAR.
import type { Check } from "../harness/verify";

export type Mandate = {
  id: string;
  revision: number;
  goal: {
    asset: "USDC"; maxUnits: number; horizonHours: number; stressShocksPct: number[]; requiredScenarios: ("fixed_shock" | "path_replay")[];
    // What counts toward the cap: every place the wallet found USDC, or the Hedera balance only.
    scope?: "all" | "hedera";
    // Finer choice of the same thing: which USDC holdings count. Overrides scope when set.
    places?: ("hedera" | "uni_wallet" | "uni_lp")[];
    // When the cap is at risk: prepare a plan for approval, or only tell the user.
    onBreach?: "plan" | "notify";
    // Evaluation trigger, separate from the unit cap: the agent only works when ETH has moved at
    // least this much from the price recorded when the mandate was confirmed. 0 or unset: every run.
    trigger?: { ethMovePct: number; baselineEthPrice?: number; baselineAt?: string };
  };
  limits: {
    maxSellUnits: number; maxSlippageBps: number; sizeToleranceUnits: number; allowedActions: ("uni_decrease_lp" | "uni_swap" | "saucer_swap")[]; quoteMaxAgeSec: number;
    decisionDeadlineSec?: number; // an answer that cannot arrive and be checked before this is not bought
    // Accounts the agent may read and trade. Unset: the connected wallet, or the demo wallets.
    accounts?: { hederaEvm?: string; uniWallet?: string; tokenId?: string };
  };
  // preferred: ENS names of experts the owner chose. For a service where the owner chose at least
  // one, the agent may pay only those; other services stay open to any verified listing. The agent
  // still buys only when the answer could change its plan.
  serviceBudget: { perCallHbar: number; perSessionHbar: number; preferred?: string[] };
  approvedAt?: string;
};

export type Ladder = { in: number; out: number }[];

export type Snapshot = {
  id: string;
  takenAt: string;
  hedera: { account: string; evm: string; usdc: number; hbar: number; usdcToHbar: Ladder; hbarPerUsdc: number };
  unichain: {
    block: string; tokenId: string; walletUsdc: number; wallet?: string;
    lp: { L: number; pa: number; pb: number; p: number }; lpUsdc: number; lpEth: number;
    usdcToWeth: Ladder;
  };
};

export type Step =
  | { chain: "unichain"; action: "remove_lp_and_swap"; reduceUnits: number; fraction: number; swapUsdc: number; minOutWeth: number }
  | { chain: "hedera"; action: "swap_usdc_hbar"; reduceUnits: number; amountUsdc: number; minOutHbar: number };

export type Plan = {
  label: string;
  steps: Step[];
  peakExposure: number;
  residualExposure: number;
  estCostUnits: number;
  feasible: boolean;
  reason?: string;
};

export type Purchase = {
  listing: string;
  service: string;
  priceHbar: number;
  accepted: boolean;
  refusedBy: string;
  checks: Check[];
  settlementTx?: string;
  result?: unknown;
  explanation?: string;
  hcsSeq?: string;
  status?: "settled" | "refused" | "ambiguous";
  paymentTxId?: string;
};

export type OfferVerdict = { name: string; service: string; priceHbar: number; ok: boolean; reason: string };

export type Question = {
  kind: "stress_test" | "exit_plan";
  text: string;
  unknown: string;
  bounds: { lo: number; hi: number; source: string };
  planIfLo: Plan;
  planIfHi: Plan;
  material: boolean;
  why: string;
};

export type Decision = {
  id: string;
  mandate: Mandate;
  snapshot: Snapshot;
  planBefore: Plan;
  questions: Question[];
  offers: OfferVerdict[][];
  purchases: Purchase[];
  planAfter: Plan;
  feesPaidHbar: number;
  outcome: "hold" | "act" | "escalate" | "notify";
  budget?: Budget;
  narrative: string;
  reasonerAgreed: boolean;
  mode: "ai" | "policy";
  aiSteps: { step: string; source: "ai" | "policy"; overridden: boolean; note: string; model?: string }[];
  hcs: { kind: string; seq: string }[];
};

export type Budget = { limitHbar: number; reservedHbar: number; paidHbar: number; leftHbar: number };

export type AgentEvent = { at: string; phase: string; message: string; data?: unknown };
