"use client";
// Wallet status in the sidebar: connect your own wallet, or keep using the demo wallets.
import { Link2, Loader2, Unlink, Wallet } from "lucide-react";
import { useWallet } from "@/lib/ui/wallet";
import { short } from "./ui";

export function WalletButton() {
  const w = useWallet();
  if (!w.connected) return (
    <div className="panel flex flex-col gap-2 p-3">
      <p className="flex items-center gap-2 text-[13px] font-bold"><Wallet size={15} className="text-ink-3" aria-hidden />Demo wallets in use</p>
      <button type="button" onClick={w.connect} className="inline-flex h-[34px] items-center justify-center gap-2 rounded-[10px] bg-blue px-3 text-[13px] font-semibold text-white hover:bg-blue-hover"><Link2 size={14} aria-hidden />Connect your wallet</button>
      {w.err && <p className="text-[12px] font-semibold text-red">{w.err}</p>}
    </div>
  );
  const ready = !!w.discovery?.owner;
  return (
    <div className="panel flex flex-col gap-1.5 p-3">
      <p className="flex items-center gap-2 text-[13px] font-bold">{w.busy ? <Loader2 size={15} className="animate-spin text-ink-3" aria-hidden /> : <Wallet size={15} className="text-blue" aria-hidden />}Your wallet</p>
      {w.accounts.slice(0, 3).map((a) => <p key={a} className="font-mono text-[12px] text-ink-2">{short(a, 5)}</p>)}
      <p className={`text-[12px] font-semibold ${ready ? "text-blue-ink" : "text-amber"}`}>{w.busy ? "Reading your positions" : ready ? "Agent works on this wallet" : "Missing a position, demo wallets used"}</p>
      <button type="button" onClick={w.disconnect} className="inline-flex h-[30px] items-center justify-center gap-1.5 rounded-[8px] border border-line px-2 text-[12.5px] font-semibold hover:border-ink-3"><Unlink size={13} aria-hidden />Disconnect</button>
    </div>
  );
}
