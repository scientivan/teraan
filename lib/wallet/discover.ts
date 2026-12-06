// Finds what a connected wallet holds, so the app can work on the user's own portfolio instead of
// the demo wallets. A MetaMask user may connect several accounts; for each one this reads the
// Hedera account (same EVM address on Hedera testnet), its USDC, the Uniswap v3 positions it owns
// in the USDC/WETH 0.3% pool on Unichain Sepolia, and its Morpho loan.
import { parseAbi, type Hex } from "viem";
import { HEDERA_TESTNET, UNICHAIN_SEPOLIA as U } from "../networks";
import { tokenBalance } from "../hedera/saucerswap";
import { FEE, npmAbi, uniPublic } from "../uniswap/unichain";
import { debtOf } from "../uniswap/morpho";

const enumAbi = parseAbi([
  "function balanceOf(address) view returns (uint256)",
  "function tokenOfOwnerByIndex(address, uint256) view returns (uint256)",
]);

export type AccountInfo = {
  address: Hex; hederaAccount: string | null; hederaUsdc: number;
  positions: { tokenId: string; liquidity: string }[]; loanUsdc: number;
};
export type Discovery = { accounts: AccountInfo[]; owner: { hederaEvm: Hex; uniWallet: Hex; tokenId: string } | null; loanWallet: Hex | null; missing: string[] };

async function hederaAccount(evm: Hex) {
  const r = await fetch(`${HEDERA_TESTNET.mirrorNode}/accounts/${evm}`);
  if (!r.ok) return null;
  return ((await r.json()) as { account?: string }).account ?? null;
}

async function positionsOf(owner: Hex) {
  const c = uniPublic(), npm = U.positionManager as Hex;
  const n = Number(await c.readContract({ address: npm, abi: enumAbi, functionName: "balanceOf", args: [owner] }));
  const out: { tokenId: string; liquidity: string }[] = [];
  for (let i = Math.max(0, n - 20); i < n; i++) { // newest 20 positions are enough for a demo
    const id = await c.readContract({ address: npm, abi: enumAbi, functionName: "tokenOfOwnerByIndex", args: [owner, BigInt(i)] });
    const p = await c.readContract({ address: npm, abi: npmAbi, functionName: "positions", args: [id] });
    const ours = p[2].toLowerCase() === U.usdc.toLowerCase() && p[3].toLowerCase() === U.weth.toLowerCase() && p[4] === FEE;
    if (ours && p[7] > 0n) out.push({ tokenId: id.toString(), liquidity: p[7].toString() });
  }
  return out;
}

export async function discover(addresses: Hex[]): Promise<Discovery> {
  const accounts = await Promise.all(addresses.slice(0, 5).map(async (a): Promise<AccountInfo> => {
    const [acct, positions, loan] = await Promise.all([hederaAccount(a), positionsOf(a).catch(() => []), debtOf(a).catch(() => null)]);
    const usdc = acct ? Number(await tokenBalance("USDC", a).catch(() => 0n)) / 1e6 : 0;
    return { address: a, hederaAccount: acct, hederaUsdc: usdc, positions, loanUsdc: loan ? Number(loan.debtUsdc) / 1e6 : 0 };
  }));
  const hed = accounts.filter((x) => x.hederaAccount).sort((a, b) => b.hederaUsdc - a.hederaUsdc)[0];
  const lp = accounts.find((x) => x.positions.length);
  const missing = [...(hed ? [] : ["a Hedera testnet account (send any HBAR to the address to create one)"]), ...(lp ? [] : ["a Uniswap v3 USDC/WETH 0.3% position on Unichain Sepolia"])];
  return {
    accounts,
    owner: hed && lp ? { hederaEvm: hed.address, uniWallet: lp.address, tokenId: lp.positions.at(-1)!.tokenId } : null,
    loanWallet: accounts.find((x) => x.loanUsdc > 0)?.address ?? null,
    missing,
  };
}
