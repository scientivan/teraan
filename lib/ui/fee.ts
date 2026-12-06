"use client";
// Client side of the fee account: sign the authorisation once, fund it from the wallet, read the
// balance, and get unspent HBAR back. See lib/wallet/fee.ts for why it exists.
import { useCallback, useEffect, useState } from "react";
import { ensureChain, eth } from "./wallet";

export type FeeAuth = { owner: string; mandateId: string; signature: string };
type Status = { evm: string; accountId: string | null; balanceHbar: number; hollow: boolean };

const keyOf = (owner: string, mandateId: string) => `teraan.fee.${owner.toLowerCase()}.${mandateId}`;
const message = (owner: string, mandateId: string) =>
  `Teraan: open a fee account for mandate ${mandateId}, owned by ${owner.toLowerCase()}. ` +
  `Expert answers for this mandate are paid from it. Unspent HBAR returns to this address.`;

export function readFeeAuth(owner?: string | null, mandateId?: string): FeeAuth | undefined {
  if (!owner || !mandateId || typeof window === "undefined") return undefined;
  const v = localStorage.getItem(keyOf(owner, mandateId));
  return v ? (JSON.parse(v) as FeeAuth) : undefined;
}

export function useFeeAccount(owner: string | null | undefined, mandateId: string) {
  const [auth, setAuth] = useState<FeeAuth | undefined>();
  const [status, setStatus] = useState<Status | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [lastTx, setLastTx] = useState<string | null>(null);

  const call = useCallback(async (a: FeeAuth, action: "status" | "refund") => {
    const r = await fetch("/api/fee", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ auth: a, action }) });
    const j = await r.json();
    if (!r.ok) throw new Error(j.error ?? r.statusText);
    return j;
  }, []);
  const refresh = useCallback(async (a = auth) => { if (a) setStatus(await call(a, "status")); }, [auth, call]);

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { const a = readFeeAuth(owner, mandateId); setAuth(a); setStatus(null); if (a) call(a, "status").then(setStatus).catch(() => {}); }, [owner, mandateId, call]);

  const run = async (label: string, f: () => Promise<void>) => { setBusy(label); setErr(null); try { await f(); } catch (e) { setErr(String((e as { message?: string }).message ?? e).slice(0, 200)); } finally { setBusy(null); } };

  const authorize = () => run("Waiting for your signature", async () => {
    const p = eth(); if (!p || !owner) throw new Error("connect a wallet first");
    const signature = (await p.request({ method: "personal_sign", params: [message(owner, mandateId), owner] })) as string;
    const a = { owner, mandateId, signature };
    localStorage.setItem(keyOf(owner, mandateId), JSON.stringify(a));
    setAuth(a); await refresh(a);
  });
  const fund = (hbar: number) => run("Waiting for your wallet", async () => {
    const p = eth(); if (!p || !owner || !auth) throw new Error("authorise the fee account first");
    const st = status ?? (await call(auth, "status"));
    await ensureChain(p, 296);
    // The Hedera JSON-RPC relay counts value in 18 decimals (weibars).
    const hash = (await p.request({ method: "eth_sendTransaction", params: [{ from: owner, to: st.evm, value: "0x" + (BigInt(Math.round(hbar * 1e8)) * 10_000_000_000n).toString(16), gas: "0x" + (800_000).toString(16) }] })) as string;
    setLastTx(hash);
    for (let i = 0; i < 10; i++) { await new Promise((r) => setTimeout(r, 3000)); const s = await call(auth, "status"); setStatus(s); if (s.balanceHbar > (st.balanceHbar ?? 0)) break; }
  });
  const refund = () => run("Returning unspent HBAR", async () => {
    if (!auth) return;
    const before = status?.balanceHbar ?? Infinity;
    const j = await call(auth, "refund"); setLastTx(j.txId);
    // The mirror node lags consensus by a few seconds; poll until the balance drops.
    for (let i = 0; i < 8; i++) { await new Promise((r) => setTimeout(r, 2500)); const s = await call(auth, "status"); setStatus(s); if (s.balanceHbar < before) break; }
  });
  return { auth, status, busy, err, lastTx, authorize, fund, refund, refresh };
}
