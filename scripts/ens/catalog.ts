// Catalog of the five Teraan listings published under teraan.eth.
// methodHash comes from lib/harness/sealed.generated.json (run `pnpm seal` after editing a method),
// so the hash on ENS is always the hash of the exact code the harness runs.
import type { Listing } from "../../lib/ens/listings";
import sealed from "../../lib/harness/sealed.generated.json";
import { opt } from "../env";

const base = opt("TERAAN_PUBLIC_URL", "https://teraan.vercel.app");
const SELLER_A = opt("SELLER_A_ACCOUNT_ID", "0.0.11749800");
const SELLER_B = opt("SELLER_B_ACCOUNT_ID", "0.0.11749802");

type Draft = Omit<Listing, "endpoint" | "status" | "proof" | "context"> & { summary: string };

const drafts: Draft[] = [
  {
    name: "stress-a.teraan.eth", service: "stress_test", version: "1.0.0", methodHash: "pending",
    model: "gemini-3.1-flash-lite,gemini-3.5-flash-lite", price: "0.3 HBAR", payTo: SELLER_A, etaSec: 20,
    coverage: { chains: ["hedera-testnet", "unichain-sepolia"], assets: ["USDC"], scenarios: ["fixed_shock"] },
    summary: "Stablecoin exposure across a Hedera balance and a Uniswap v3 LP position under fixed price shocks.",
  },
  {
    name: "stress-b.teraan.eth", service: "stress_test", version: "1.0.0", methodHash: "pending",
    model: "gemini-3.6-flash,gemini-3.5-flash-lite", price: "0.6 HBAR", payTo: SELLER_B, etaSec: 40,
    coverage: { chains: ["hedera-testnet", "unichain-sepolia"], assets: ["USDC"], scenarios: ["fixed_shock", "path_replay"] },
    summary: "Same output format as stress-a, computed by replaying price paths so LP range exits mid-path are captured.",
  },
  {
    name: "exit.teraan.eth", service: "exit_plan", version: "1.0.0", methodHash: "pending",
    model: "gemini-3.6-flash,gemini-3.1-flash-lite", price: "0.5 HBAR", payTo: SELLER_A, etaSec: 30,
    coverage: { chains: ["hedera-testnet", "unichain-sepolia"], assets: ["USDC"], scenarios: ["multi_size_quotes"] },
    summary: "Splits a reduction target between SaucerSwap and Uniswap using quotes at several sizes, with minimum outputs.",
  },
  {
    name: "lprange.teraan.eth", service: "lp_range", version: "1.0.0", methodHash: "pending",
    model: "gemini-3.5-flash-lite,gemini-3.6-flash", price: "0.4 HBAR", payTo: SELLER_B, etaSec: 30,
    coverage: { chains: ["unichain-sepolia"], assets: ["USDC", "WETH"], scenarios: ["pool_state"] },
    summary: "Compares candidate Uniswap v3 ranges from current pool state.",
  },
  {
    name: "repay.teraan.eth", service: "debt_repay", version: "1.2.0", methodHash: "pending",
    model: "gemini-3.5-flash-lite,gemini-3.1-flash-lite", price: "0.4 HBAR", payTo: SELLER_A, etaSec: 30,
    coverage: { chains: ["unichain-sepolia"], assets: ["USDC", "WETH"], scenarios: ["swap_plan"] },
    summary: "Plans a loan repayment on Morpho Blue (Unichain Sepolia): repayment amount with an interest buffer, and a Uniswap swap only for the shortfall.",
  },
];

const hashes = sealed as Record<string, { methodHash: string }>;

export const catalog: Omit<Listing, "status" | "proof">[] = drafts.map(({ summary, ...d }) => ({
  ...d,
  methodHash: hashes[d.name.split(".")[0]].methodHash,
  endpoint: `${base}/api/sellers/${d.name.split(".")[0]}`,
  context: JSON.stringify({ service: d.service, summary, payment: "x402 on Hedera testnet", proof: "mock TEE attestation (see README)" }),
}));
