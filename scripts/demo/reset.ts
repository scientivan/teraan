// Puts the demo wallet back into a state where both recorded branches happen:
//  - "Public data is enough" preset (cap 350): the public upper bound stays under the cap,
//    so the agent holds without buying.
//  - "Hard case" preset (cap 230): the public bounds straddle the cap, the agent buys a stress
//    test, and the true peak lands about 10 units over the cap, so it plans a reduction.
// Each execution sells USDC, so after a run the true peak drops. This script tops the Hedera
// balance back up by swapping HBAR into USDC on SaucerSwap until the true peak is near TARGET.
// Usage: npx tsx scripts/demo/reset.ts [--dry]
import { formatUnits, type Hex } from "viem";
import { hexKey, need } from "../env";
import { takeSnapshot } from "../../lib/agent/snapshot";
import { exitQuestion, HBAR_IN_UNITS, lpUsdcExact, otherUsdc, publicExposureBounds } from "../../lib/agent/policy";
import { DEFAULT_MANDATE } from "../../lib/agent/defaults";
import { DEMO_PRESETS } from "../../lib/agent/presets";
import { quote, swapExactHbarIn } from "../../lib/hedera/saucerswap";

const HARD = DEMO_PRESETS.hard.maxUnits;
const EASY = DEMO_PRESETS.easy.maxUnits;
const TARGET = HARD + 10; // true peak the hard case should land on
const dry = process.argv.includes("--dry");

async function read() {
  const s = await takeSnapshot({ buyerEvm: need("BUYER_WALLET") as Hex, uniWallet: need("EVM_WALLET") as Hex, tokenId: BigInt(process.env.UNI_LP_TOKEN_ID || "418394") });
  const maxUp = Math.max(...DEFAULT_MANDATE.goal.stressShocksPct) / 100;
  const truePeak = otherUsdc(s) + lpUsdcExact(s.unichain.lp, s.unichain.lp.p * (1 + maxUp));
  const b = publicExposureBounds(s, DEFAULT_MANDATE);
  return { s, truePeak, b };
}

function report(r: Awaited<ReturnType<typeof read>>) {
  console.log(`exposure now ${r.b.lo.toFixed(2)}, public upper bound ${r.b.hi.toFixed(2)}, true peak at +20% ${r.truePeak.toFixed(2)}`);
  console.log(`  easy preset (cap ${EASY}): ${r.b.hi < EASY ? "OK, holds without buying" : "NOT OK, public bound reaches the cap"}`);
  console.log(`  hard preset (cap ${HARD}): ${r.b.lo <= HARD && r.b.hi > HARD && r.truePeak > HARD + 3 ? `OK, buys then reduces ${(r.truePeak - HARD).toFixed(1)} units` : "NOT OK"}`);
  const c = DEMO_PRESETS.chain;
  const mc = { ...DEFAULT_MANDATE, goal: { ...DEFAULT_MANDATE.goal, maxUnits: c.maxUnits }, limits: { ...DEFAULT_MANDATE.limits, maxSlippageBps: c.maxSlippageBps } };
  const peakLp = lpUsdcExact(r.s.unichain.lp, r.s.unichain.lp.p * (1 + Math.max(...DEFAULT_MANDATE.goal.stressShocksPct) / 100));
  const q2 = exitQuestion(r.s, mc, r.truePeak, peakLp, 0.5 * HBAR_IN_UNITS);
  console.log(`  chain preset (cap ${c.maxUnits}, ${c.maxSlippageBps} bps): ${r.b.lo <= c.maxUnits && r.b.hi > c.maxUnits && q2.material ? `OK, stress test then exit plan (${q2.why})` : `NOT OK (${q2.why})`}`);
}

async function main() {
  let r = await read();
  report(r);
  const short = TARGET - r.truePeak;
  if (short <= 1) return console.log("no top-up needed");
  if (dry) return console.log(`would add ${short.toFixed(2)} USDC on Hedera`);

  // Size the HBAR amount from a live quote, with 2% headroom.
  const per100 = Number(formatUnits(await quote("WHBAR", "USDC", 100n * 100_000_000n), 6)) / 100;
  const hbar = Math.ceil((short / per100) * 1.02);
  const expected = await quote("WHBAR", "USDC", BigInt(hbar) * 100_000_000n);
  console.log(`swapping ${hbar} HBAR for about ${formatUnits(expected, 6)} USDC on SaucerSwap`);
  const { hash, status } = await swapExactHbarIn({
    privateKey: hexKey("BUYER_KEY"), tokenOut: "USDC", amountInTinybar: BigInt(hbar) * 100_000_000n,
    minOut: (expected * 99n) / 100n, recipient: need("BUYER_WALLET") as Hex,
  });
  console.log(`swap ${status} https://hashscan.io/testnet/tx/${hash}`);
  r = await read();
  report(r);
}

main().catch((e) => { console.error(e); process.exit(1); });
