// Starting points for self-service seller methods. A method is plain JavaScript with one function,
// run(input), that returns { result, explainPrompt }. It runs in a QuickJS sandbox inside the CVM
// with no network, clock, or randomness; the harness makes the model call with explainPrompt.
// The result must match what the buying agent reads for that service.
export const TEMPLATES: Record<string, { input: unknown; source: string; coverage: object }> = {
  stress_test: {
    coverage: { chains: ["hedera-testnet", "unichain-sepolia"], assets: ["USDC"], scenarios: ["fixed_shock"] },
    input: { limitUnits: 185, shocksPct: [-20, -10, 10, 20], hedera: { usdc: 73.7 }, lp: { L: 4.21, pa: 26001, pb: 32077, p: 29097 }, horizonHours: 24 },
    source: `// Stress test: USDC held now and under each ETH shock.
// input: { limitUnits, shocksPct[], hedera: { usdc }, lp: { L, pa, pb, p }, horizonHours }
function lpUsdc(lp, price) {
  if (price <= lp.pa) return 0;
  const s = Math.sqrt(Math.min(price, lp.pb));
  return lp.L * (s - Math.sqrt(lp.pa));
}
function run(input) {
  const scenarios = input.shocksPct.map(function (shock) {
    const lp = lpUsdc(input.lp, input.lp.p * (1 + shock / 100));
    return { shockPct: shock, lpUsdc: lp, total: input.hedera.usdc + lp };
  });
  const peakTotal = Math.max.apply(null, scenarios.map(function (x) { return x.total; }));
  return {
    result: { peakTotal: peakTotal, unitsToReduce: Math.max(0, peakTotal - input.limitUnits), scenarios: scenarios },
    explainPrompt: "In two sentences, explain why the peak USDC exposure is " + peakTotal.toFixed(2) + " units against a limit of " + input.limitUnits + ".",
  };
}`,
  },
  exit_plan: {
    coverage: { chains: ["hedera-testnet", "unichain-sepolia"], assets: ["USDC"], scenarios: ["multi_size_quotes"] },
    input: { reduceUnits: 46.3, maxSlippageBps: 30, step: 0.5, hedera: { availableUsdc: 28.7, gasUsd: 2.32, ladder: [{ in: 1, out: 0.7 }, { in: 30, out: 21 }] }, uniswap: { availableUsdc: 120, gasUsd: 0.015, ladder: [{ in: 1, out: 0.000034 }, { in: 150, out: 0.005 }] } },
    source: `// Exit plan: split a reduction between Uniswap and Hedera, cheapest venue first.
// input: { reduceUnits, maxSlippageBps, hedera: { availableUsdc, gasUsd }, uniswap: { availableUsdc, gasUsd } }
function run(input) {
  const venues = [
    { chain: "unichain", avail: input.uniswap.availableUsdc, gas: input.uniswap.gasUsd },
    { chain: "hedera", avail: input.hedera.availableUsdc, gas: input.hedera.gasUsd },
  ].sort(function (a, b) { return a.gas - b.gas; });
  let left = input.reduceUnits;
  const steps = [];
  for (const v of venues) {
    if (left <= 0) break;
    const amount = Math.min(left, v.avail);
    if (amount > 0) { steps.push({ chain: v.chain, amountIn: Math.round(amount * 100) / 100 }); left -= amount; }
  }
  return {
    result: { feasible: left <= 1e-9, steps: steps },
    explainPrompt: "In two sentences, explain this split of " + input.reduceUnits + " USDC: " + JSON.stringify(steps) + ".",
  };
}`,
  },
  lp_range: {
    coverage: { chains: ["unichain-sepolia"], assets: ["USDC", "WETH"], scenarios: ["pool_state"] },
    input: { p: 29097, widthsPct: [3, 5, 10, 20], shocksPct: [-20, -10, 10, 20], depositUsd: 20.7 },
    source: `// LP range: recommend the narrowest width that keeps the price inside after the smallest shock.
// input: { p, widthsPct[], shocksPct[], depositUsd }
function run(input) {
  const smallest = Math.min.apply(null, input.shocksPct.map(Math.abs));
  const pick = input.widthsPct.filter(function (w) { return w > smallest; })[0] || input.widthsPct[input.widthsPct.length - 1];
  const recommended = { widthPct: pick, priceLower: input.p * (1 - pick / 100), priceUpper: input.p * (1 + pick / 100) };
  return { result: { recommended: recommended }, explainPrompt: "In two sentences, explain why a " + pick + "% range suits this position." };
}`,
  },
  debt_repay: {
    coverage: { chains: ["unichain-sepolia"], assets: ["USDC", "WETH"], scenarios: ["uniswap_v3"] },
    input: { debtAsset: "USDC", debtAmount: 5, walletBalance: 3.9, payWith: "WETH", pricePerUnit: 0.0000344, maxSlippageBps: 100, bufferBps: 20 },
    source: `// Debt repayment: swap only the shortfall, with a small buffer and a slippage floor.
// input: { debtAmount, walletBalance, pricePerUnit (WETH per USDC), maxSlippageBps, bufferBps }
function run(input) {
  const shortfall = Math.max(0, input.debtAmount - input.walletBalance);
  const need = shortfall * (1 + input.bufferBps / 10000);
  const swap = shortfall > 0 ? { amountInMax: need * input.pricePerUnit * (1 + input.maxSlippageBps / 10000), minOut: need } : null;
  return { result: { repayAmount: input.debtAmount, shortfall: shortfall, swap: swap }, explainPrompt: "In two sentences, explain repaying " + input.debtAmount + " USDC with a shortfall of " + shortfall.toFixed(4) + "." };
}`,
  },
};
