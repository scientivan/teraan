// Catalog of the five Teraan listings published under teraan.eth.
// methodHash values are placeholders until the sealed seller methods exist; rerun
// scripts/ens/records.ts after they are built to publish the real hashes.
import type { Listing } from "../../lib/ens/listings";
import { opt } from "../env";

const base = opt("TERAAN_PUBLIC_URL", "https://teraan.vercel.app");
const SELLER_A = opt("SELLER_A_ACCOUNT_ID", "0.0.11749800");
const SELLER_B = opt("SELLER_B_ACCOUNT_ID", "0.0.11749802");

type Draft = Omit<Listing, "endpoint" | "status" | "proof" | "context"> & { summary: string };

const drafts: Draft[] = [
  {
    name: "stress-a.teraan.eth", service: "stress_test", version: "1.0.0", methodHash: "pending",
    model: "gemini-2.5-flash-lite", price: "0.3 HBAR", payTo: SELLER_A, etaSec: 20,
    coverage: { chains: ["hedera-testnet", "unichain-sepolia"], assets: ["USDC"], scenarios: ["fixed_shock"] },
    summary: "Stablecoin exposure across a Hedera balance and a Uniswap v3 LP position under fixed price shocks.",
  },
  {
    name: "stress-b.teraan.eth", service: "stress_test", version: "1.0.0", methodHash: "pending",
    model: "gemini-2.5-flash", price: "0.6 HBAR", payTo: SELLER_B, etaSec: 40,
    coverage: { chains: ["hedera-testnet", "unichain-sepolia"], assets: ["USDC"], scenarios: ["fixed_shock", "path_replay"] },
    summary: "Same output format as stress-a, computed by replaying price paths so LP range exits mid-path are captured.",
  },
  {
    name: "exit.teraan.eth", service: "exit_plan", version: "1.0.0", methodHash: "pending",
    model: "gemini-2.5-flash", price: "0.5 HBAR", payTo: SELLER_A, etaSec: 30,
    coverage: { chains: ["hedera-testnet", "unichain-sepolia"], assets: ["USDC"], scenarios: ["multi_size_quotes"] },
    summary: "Splits a reduction target between SaucerSwap and Uniswap using quotes at several sizes, with minimum outputs.",
  },
  {
    name: "lprange.teraan.eth", service: "lp_range", version: "1.0.0", methodHash: "pending",
    model: "gemini-2.5-flash", price: "0.4 HBAR", payTo: SELLER_B, etaSec: 30,
    coverage: { chains: ["unichain-sepolia"], assets: ["USDC", "WETH"], scenarios: ["pool_state"] },
    summary: "Compares candidate Uniswap v3 ranges from current pool state.",
  },
  {
    name: "repay.teraan.eth", service: "debt_repay", version: "1.0.0", methodHash: "pending",
    model: "gemini-2.5-flash", price: "0.4 HBAR", payTo: SELLER_A, etaSec: 30,
    coverage: { chains: ["unichain-sepolia"], assets: ["USDC"], scenarios: ["swap_plan"] },
    summary: "Plans a Uniswap swap to obtain the repayment asset for a lending position (preview).",
  },
];

export const catalog: Omit<Listing, "status" | "proof">[] = drafts.map(({ summary, ...d }) => ({
  ...d,
  endpoint: `${base}/api/sellers/${d.name.split(".")[0]}`,
  context: JSON.stringify({ service: d.service, summary, payment: "x402 on Hedera testnet", proof: "mock TEE attestation (see README)" }),
}));
