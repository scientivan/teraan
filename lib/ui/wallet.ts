"use client";
// The user's own wallet in the browser (MetaMask or any EIP-1193 wallet). Connecting reads which
// accounts the user shared; /api/wallet/discover finds their Hedera account, Uniswap position and
// Morpho loan. Trades are signed and sent here by the wallet; the server never holds this key.
import { useCallback, useEffect, useState } from "react";
import type { Discovery } from "../wallet/discover";
import type { TxReq } from "../wallet/exec";

type Eth = { request: (a: { method: string; params?: unknown[] }) => Promise<unknown>; on?: (e: string, f: (x: unknown) => void) => void; removeListener?: (e: string, f: (x: unknown) => void) => void };
export const eth = () => (typeof window === "undefined" ? undefined : (window as unknown as { ethereum?: Eth }).ethereum);
const KEY = "teraan.wallet";

const CHAINS: Record<number, { chainName: string; rpcUrls: string[]; nativeCurrency: { name: string; symbol: string; decimals: number }; blockExplorerUrls: string[] }> = {
  1301: { chainName: "Unichain Sepolia", rpcUrls: ["https://sepolia.unichain.org"], nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 }, blockExplorerUrls: ["https://sepolia.uniscan.xyz"] },
  296: { chainName: "Hedera Testnet", rpcUrls: ["https://testnet.hashio.io/api"], nativeCurrency: { name: "HBAR", symbol: "HBAR", decimals: 18 }, blockExplorerUrls: ["https://hashscan.io/testnet"] },
};

export function useWallet() {
  const [accounts, setAccounts] = useState<string[]>([]);
  const [discovery, setDiscovery] = useState<Discovery | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const load = useCallback(async (list: string[]) => {
    setAccounts(list);
    if (!list.length) { setDiscovery(null); return; }
    setBusy(true);
    try {
      const r = await fetch("/api/wallet/discover", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ addresses: list }) });
      const j = await r.json(); if (!r.ok) throw new Error(j.error);
      setDiscovery(j);
    } catch (e) { setErr(String(e).replace(/^Error: /, "")); } finally { setBusy(false); }
  }, []);

  useEffect(() => {
    const p = eth();
    if (!p || localStorage.getItem(KEY) !== "on") return;
    p.request({ method: "eth_accounts" }).then((a) => load(a as string[])).catch(() => {});
    const onChange = (a: unknown) => { load(a as string[]); window.dispatchEvent(new Event("teraan-wallet")); };
    p.on?.("accountsChanged", onChange);
    return () => p.removeListener?.("accountsChanged", onChange);
  }, [load]);
  useEffect(() => {
    const f = () => { const p = eth(); if (p && localStorage.getItem(KEY) === "on") p.request({ method: "eth_accounts" }).then((a) => load(a as string[])); else load([]); };
    window.addEventListener("teraan-wallet", f);
    return () => window.removeEventListener("teraan-wallet", f);
  }, [load]);

  const connect = async () => {
    setErr(null);
    const p = eth();
    if (!p) { setErr("No browser wallet found. Install MetaMask, or continue with Teraan’s testnet accounts."); return; }
    try {
      const a = (await p.request({ method: "eth_requestAccounts" })) as string[];
      localStorage.setItem(KEY, "on"); await load(a); window.dispatchEvent(new Event("teraan-wallet"));
    } catch (e) { setErr(String((e as { message?: string }).message ?? e)); }
  };
  const disconnect = () => { localStorage.removeItem(KEY); load([]); window.dispatchEvent(new Event("teraan-wallet")); };
  const connected = accounts.length > 0;
  return { available: !!eth(), connected, accounts, discovery, busy, err, connect, disconnect, refresh: () => load(accounts) };
}

export async function ensureChain(p: Eth, chainId: number) {
  const hex = "0x" + chainId.toString(16);
  if ((await p.request({ method: "eth_chainId" })) === hex) return;
  try { await p.request({ method: "wallet_switchEthereumChain", params: [{ chainId: hex }] }); }
  catch (e) {
    if ((e as { code?: number }).code !== 4902) throw e;
    await p.request({ method: "wallet_addEthereumChain", params: [{ chainId: hex, ...CHAINS[chainId] }] });
  }
}

// Sends one transaction the server built. The wallet shows it to the user, who signs or rejects.
export async function sendWithWallet(t: TxReq): Promise<string> {
  const p = eth(); if (!p) throw new Error("no browser wallet");
  const acc = ((await p.request({ method: "eth_accounts" })) as string[]).map((a) => a.toLowerCase());
  if (!acc.includes(t.from.toLowerCase())) throw new Error(`Switch the wallet to account ${t.from}, then press Continue.`);
  await ensureChain(p, t.chainId);
  return (await p.request({ method: "eth_sendTransaction", params: [{ from: t.from, to: t.to, data: t.data, value: "0x" + BigInt(t.value).toString(16), gas: "0x" + BigInt(t.gas).toString(16) }] })) as string;
}

export type Sent = { label: string; chain: "unichain" | "hedera"; hash: string };
// Runs the server's state machine: post what was sent, sign what comes back, until it finishes.
// Returns the final JSON (execution or result), or throws with the reason it stopped. `sent` is
// kept by the caller, so a rejected or interrupted run resumes without resending anything.
export async function runWalletFlow<T>(endpoint: string, body: object, sent: Sent[], onTx: (t: TxReq, phase: "ask" | "sent", hash?: string) => void): Promise<T> {
  for (let round = 0; round < 8; round++) {
    const r = await fetch(endpoint, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...body, sent }) });
    const j = await r.json();
    if (j.error || j.note) throw new Error(j.error ?? j.note);
    if (j.execution || j.result) return j as T;
    for (const t of j.next as TxReq[]) {
      onTx(t, "ask");
      const hash = await sendWithWallet(t);
      sent.push({ label: t.label, chain: t.chain, hash });
      onTx(t, "sent", hash);
    }
  }
  throw new Error("too many rounds, stopped");
}
