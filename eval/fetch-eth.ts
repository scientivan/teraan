// Downloads one year of hourly ETH-USD candles from Coinbase's public market data API (no key).
// Saved as [unixSeconds, close] pairs in eval/data/eth-usd-1h.json so the replay is reproducible offline.
// Usage: npx tsx eval/fetch-eth.ts
import { writeFileSync } from "node:fs";

const HOUR = 3600, STEP = 300 * HOUR; // Coinbase returns at most 300 candles per request
async function main() {
  const end = Math.floor(Date.UTC(2026, 11, 1) / 1000); // 1 Dec 2026 00:00 UTC, fixed so reruns match
  const start = end - 365 * 24 * HOUR;
  const rows = new Map<number, number>();
  for (let a = start; a < end; a += STEP) {
    const b = Math.min(end, a + STEP);
    const url = `https://api.exchange.coinbase.com/products/ETH-USD/candles?granularity=3600&start=${new Date(a * 1000).toISOString()}&end=${new Date(b * 1000).toISOString()}`;
    const r = await fetch(url, { headers: { "user-agent": "teraan-eval" } });
    if (!r.ok) throw new Error(`${r.status} ${await r.text()}`);
    for (const [t, , , , close] of (await r.json()) as number[][]) rows.set(t, close);
    await new Promise((res) => setTimeout(res, 250));
  }
  const series = [...rows.entries()].sort((x, y) => x[0] - y[0]);
  writeFileSync("eval/data/eth-usd-1h.json", JSON.stringify({ source: "Coinbase Exchange public candles, ETH-USD, 1h close", start, end, series }) + "\n");
  console.log(`candles ${series.length}, ${new Date(series[0][0] * 1000).toISOString()} .. ${new Date(series.at(-1)![0] * 1000).toISOString()}`);
}
main().catch((e) => { console.error(e); process.exit(1); });
