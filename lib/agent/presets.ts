// Demo presets used in the recorded video. Each keeps every other mandate value.
// easy: the public upper bound stays under the cap, so the agent decides without buying.
// hard: the public bounds straddle the cap, so the agent buys a stress test before deciding.
// chain: a stress test first, then the cut it reveals is larger than the Uniswap sizes the wallet
//   was quoted within 0.3% slippage, so routing it all through Uniswap needs an exit plan; without
//   one the wallet pays Hedera gas for part of it. The stress result is the exit plan's input.
// scripts/demo/reset.ts checks the wallet still produces all three branches.
export const DEMO_PRESETS = {
  easy: { maxUnits: 350, maxSlippageBps: 100, label: "Demo, public data is enough", text: "Cap 350 units. The worst public estimate stays under it, so no answer is bought." },
  hard: { maxUnits: 230, maxSlippageBps: 100, label: "Demo, hard case", text: "Cap 230 units. Public data cannot tell if the cap breaks, so the agent buys a stress test." },
  chain: { maxUnits: 185, maxSlippageBps: 30, label: "Demo, two services", text: "Cap 185 units, slippage 0.3%. The stress test shows a cut too big for the quoted Uniswap sizes, so the agent also buys an exit plan." },
} as const;
