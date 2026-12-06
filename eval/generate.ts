// Synthetic replay episodes, calibrated to the testnet quotes Teraan reads live.
// Seeded, so the same command always produces the same file. 60 episodes: 20 dev, 40 test.
// The test manifest (episode IDs + sha256) is committed BEFORE the policy is run on test episodes.
// Usage: npx tsx eval/generate.ts
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";

export type Episode = {
  id: string; split: "dev" | "test"; seed: number;
  start: { p: number; L: number; pa: number; pb: number; hederaUsdc: number; walletUsdc: number };
  mandate: { maxUnits: number; shocksPct: number[]; requirePath: boolean; maxSellUnits: number; maxSlippageBps: number; toleranceUnits: number };
  liquidity: { hederaDepth: number; uniswapDepth: number };
  path: number[]; // 25 prices: start + 24 hourly steps
  jump: number | null;
};

// Mulberry32 + Box-Muller, the same generator family the seller methods use.
function rng(seed: number) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const gauss = (r: () => number) => Math.sqrt(-2 * Math.log(Math.max(r(), 1e-12))) * Math.cos(2 * Math.PI * r());
const U = (r: () => number, a: number, b: number) => a + (b - a) * r();
const round = (x: number, d = 4) => Math.round(x * 10 ** d) / 10 ** d;

export function makeEpisode(i: number): Episode {
  const seed = 1000 + i, r = rng(seed);
  const p = 29000 * U(r, 0.97, 1.03);
  const width = U(r, 0.06, 0.16), skew = U(r, -0.4, 0.4);
  const pa = p * (1 - width * (1 + skew)), pb = p * (1 + width * (1 - skew));
  const lpUsdcNow = U(r, 40, 220);
  const L = lpUsdcNow / (Math.sqrt(p) - Math.sqrt(pa));
  const hederaUsdc = U(r, 10, 80), walletUsdc = U(r, 0, 40);
  const now = hederaUsdc + walletUsdc + lpUsdcNow;
  const mandate = {
    maxUnits: Math.round(now * U(r, 1.02, 1.7)),
    shocksPct: r() < 0.7 ? [-20, -10, 10, 20] : [-15, -5, 5, 15],
    requirePath: r() < 0.3,
    maxSellUnits: 150,
    maxSlippageBps: r() < 0.7 ? 100 : 50,
    toleranceUnits: 3,
  };
  const vol = U(r, 0.6, 2.0), sigma = vol * Math.sqrt(1 / 8760);
  const jumpAt = r() < 0.25 ? Math.floor(U(r, 2, 22)) : -1;
  const jump = jumpAt >= 0 ? (r() < 0.6 ? 1 : -1) * U(r, 0.08, 0.22) : null;
  const path = [p];
  for (let t = 1; t <= 24; t++) {
    let x = path[t - 1] * Math.exp(-0.5 * sigma * sigma + sigma * gauss(r));
    if (t === jumpAt && jump !== null) x *= 1 + jump;
    path.push(round(x, 2));
  }
  return {
    id: `ep-${String(i).padStart(2, "0")}`, split: i < 20 ? "dev" : "test", seed,
    start: { p: round(p, 2), L: round(L, 6), pa: round(pa, 2), pb: round(pb, 2), hederaUsdc: round(hederaUsdc, 4), walletUsdc: round(walletUsdc, 4) },
    mandate, liquidity: { hederaDepth: round(U(r, 0.5, 2), 3), uniswapDepth: round(U(r, 0.3, 2), 3) },
    path, jump: jump === null ? null : round(jump, 4),
  };
}

if (process.argv[1]?.endsWith("generate.ts") && !["v2", "v3"].includes(process.argv[2] ?? "")) {
  const episodes = Array.from({ length: 60 }, (_, i) => makeEpisode(i));
  writeFileSync("eval/episodes.json", JSON.stringify(episodes, null, 1) + "\n");
  const test = episodes.filter((e) => e.split === "test");
  const sha = createHash("sha256").update(JSON.stringify(test)).digest("hex");
  writeFileSync("eval/test-manifest.json", JSON.stringify({ frozenAt: new Date().toISOString(), generator: "eval/generate.ts", count: test.length, ids: test.map((e) => e.id), sha256: sha }, null, 2) + "\n");
  console.log(`episodes ${episodes.length} (dev 20, test ${test.length}); test sha256 ${sha}`);
}

// ---------- v2: real ETH price paths ----------
// Same position and mandate generator as v1, but the 24-hour price path is a real hourly ETH-USD
// window (Coinbase), rescaled so it starts at the episode's pool price. Dev windows come from the
// first half of the year, test windows from the second half, so tuning never sees test-period prices.
// Usage: npx tsx eval/generate.ts v2
export function makeEpisodeV2(i: number, series: [number, number][]): Episode & { window: { startUnix: number; ethUsdStart: number; maxMovePct: number } } {
  const base = makeEpisode(i);
  const r = rng(5000 + i);
  const half = Math.floor(series.length / 2);
  const [lo, hi] = base.split === "dev" ? [0, half - 25] : [half, series.length - 25];
  const k = lo + Math.floor(r() * (hi - lo));
  const win = series.slice(k, k + 25);
  const p0 = base.start.p;
  const path = win.map(([, c]) => round((p0 * c) / win[0][1], 2));
  const maxMovePct = round(Math.max(...win.map(([, c]) => Math.abs(c / win[0][1] - 1))) * 100, 2);
  return { ...base, id: `v2-${String(i).padStart(2, "0")}`, path, jump: null, window: { startUnix: win[0][0], ethUsdStart: win[0][1], maxMovePct } };
}

if (process.argv[1]?.endsWith("generate.ts") && process.argv[2] === "v2") {
  const { series } = JSON.parse(readFileSync("eval/data/eth-usd-1h.json", "utf8")) as { series: [number, number][] };
  const episodes = Array.from({ length: 60 }, (_, i) => makeEpisodeV2(i, series));
  writeFileSync("eval/episodes-v2.json", JSON.stringify(episodes, null, 1) + "\n");
  const test = episodes.filter((e) => e.split === "test");
  const sha = createHash("sha256").update(JSON.stringify(test)).digest("hex");
  writeFileSync("eval/test-manifest-v2.json", JSON.stringify({ frozenAt: new Date().toISOString(), generator: "eval/generate.ts v2", priceData: "eval/data/eth-usd-1h.json", count: test.length, ids: test.map((e) => e.id), sha256: sha }, null, 2) + "\n");
  console.log(`v2 episodes ${episodes.length}; test sha256 ${sha}; max 24h move ${Math.max(...episodes.map((e) => e.window.maxMovePct))}%`);
}

// ---------- v3: fresh test split ----------
// The v2 test split was seen when the gas-aware policy was designed (6 Dec 2026), so a new test
// split is frozen BEFORE any tuning: 40 new episodes (indices 100-139, new seeds, test-half price
// windows). Dev episodes are the v2 dev episodes unchanged. Tune on dev only, run test once.
// Usage: npx tsx eval/generate.ts v3
if (process.argv[1]?.endsWith("generate.ts") && process.argv[2] === "v3") {
  const { series } = JSON.parse(readFileSync("eval/data/eth-usd-1h.json", "utf8")) as { series: [number, number][] };
  const dev = Array.from({ length: 20 }, (_, i) => makeEpisodeV2(i, series));
  const test = Array.from({ length: 40 }, (_, j) => { const e = makeEpisodeV2(100 + j, series); return { ...e, id: `v3-${100 + j}` }; });
  writeFileSync("eval/episodes-v3.json", JSON.stringify([...dev, ...test], null, 1) + "\n");
  const sha = createHash("sha256").update(JSON.stringify(test)).digest("hex");
  writeFileSync("eval/test-manifest-v3.json", JSON.stringify({ frozenAt: new Date().toISOString(), generator: "eval/generate.ts v3", priceData: "eval/data/eth-usd-1h.json", count: test.length, ids: test.map((e) => e.id), sha256: sha, note: "frozen before the gas-aware, value-of-information policy was tuned" }, null, 2) + "\n");
  console.log(`v3 episodes ${dev.length + test.length} (dev ${dev.length}, test ${test.length}); test sha256 ${sha}`);
}
