// Re-scores the frozen v2 test results with gas measured on real testnet receipts instead of the
// assumed constants in lib/agent/policy.ts (GAS_UNITS). Plans are not re-chosen: this only
// changes the cost column, so it shows how much the assumption moved the totals.
// Measured on run dec-mxatiatw-14f8 (6 Dec 2026):
//   Unichain remove-liquidity + swap: 2 txs, 318,618 gas at 0.0015 gwei plus L1 data fees
//     = about 5.1e-7 ETH = 0.015 units at 29,190 USDC per WETH.
//   SaucerSwap swap through the Hashio relay: 1.667 HBAR charged (Hedera bills at least 80% of the
//     1,000,000 gas limit) = 2.67 units at the eval's 1.6 units per HBAR.
// Usage: npx tsx eval/rescore-gas.ts eval/results/v2-5b17ee2-test.json
import { readFileSync, writeFileSync } from "node:fs";
// The v2 test run used these assumed constants (lib/agent/policy.ts before 6 Dec 2026 08:30 WIB).
const GAS_UNITS = { unichain: 0.05, hedera: 0.02 };

const MEASURED = { unichain: 0.015, hederaHbar: 1.667 };
type R = { mode: string; plan: string; totalCostUnits: number; violation: boolean; oversold: number };
const file = process.argv[2];
const d = JSON.parse(readFileSync(file, "utf8")) as { hbarInUnits: number; episodes: { id: string; results: R[] }[] };
const measuredHedera = MEASURED.hederaHbar * d.hbarInUnits;
const chains = (plan: string) => ({ uni: /uniswap|split/.test(plan), hed: /hedera|split/.test(plan) });

const modes = new Map<string, { before: number; after: number; hederaPlans: number; n: number }>();
for (const e of d.episodes) for (const r of e.results) {
  const c = chains(r.plan);
  const delta = (c.uni ? MEASURED.unichain - GAS_UNITS.unichain : 0) + (c.hed ? measuredHedera - GAS_UNITS.hedera : 0);
  const m = modes.get(r.mode) ?? { before: 0, after: 0, hederaPlans: 0, n: 0 };
  m.before += r.totalCostUnits; m.after += r.totalCostUnits + delta; m.hederaPlans += c.hed ? 1 : 0; m.n++;
  modes.set(r.mode, m);
}
const out = { source: file, measured: { unichainUnits: MEASURED.unichain, hederaHbar: MEASURED.hederaHbar, hederaUnits: measuredHedera }, assumed: GAS_UNITS, modes: Object.fromEntries([...modes].map(([k, v]) => [k, { totalCostBefore: +v.before.toFixed(2), totalCostWithMeasuredGas: +v.after.toFixed(2), plansUsingHedera: v.hederaPlans, episodes: v.n }])) };
writeFileSync(file.replace(/\.json$/, "-gas.json"), JSON.stringify(out, null, 2) + "\n");
console.log(JSON.stringify(out, null, 2));
