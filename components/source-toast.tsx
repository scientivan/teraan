"use client";
// Bottom-right notice that stays on screen whenever the figures come from Teraan's own testnet
// accounts instead of the connected wallet: no wallet connected, or the wallet lacks the
// positions the services work on. The data itself is still read live from the chains.
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Info, Link2, X } from "lucide-react";
import { useWallet } from "@/lib/ui/wallet";

export function SourceToast() {
  const path = usePathname();
  return path === "/app" || path === "/app/agent" ? <PortfolioSourceToast /> : null;
}

function PortfolioSourceToast() {
  const w = useWallet();
  const [closed, setClosed] = useState<string>();
  if (w.busy || (w.connected && !w.discovery)) return null;
  if (w.connected && w.discovery?.owner) return null;
  const reason = !w.connected ? "No wallet connected" : (w.discovery?.missing ?? []).some((m) => /Uniswap/.test(m)) ? "Your wallet has no Uniswap position" : "Your wallet lacks a supported position";
  // Closing hides this notice until the reason changes (connect, disconnect, other wallet).
  if (closed === reason) return null;
  return (
    <aside role="status" className="source-toast">
      <span className="grid size-8 shrink-0 place-items-center rounded-[10px] bg-amber-soft text-amber"><Info size={16} aria-hidden /></span>
      <div className="min-w-0 flex-1">
        <p className="text-[13px] font-semibold">Showing Teraan&apos;s Testnet Accounts</p>
        <p className="mt-0.5 text-[12px] leading-snug text-ink-2" title={w.discovery?.missing.join(", ")}>{reason}, so live data from Teraan&apos;s accounts is shown.</p>
        {!w.connected && <button type="button" onClick={w.connect} className="mt-2 inline-flex h-7 items-center gap-1.5 rounded-full bg-blue px-3 text-[12px] font-semibold text-white hover:bg-blue-hover"><Link2 size={13} aria-hidden />Connect your wallet</button>}
      </div>
      <button type="button" onClick={() => setClosed(reason)} aria-label="Close notice" className="-mr-1 -mt-1 grid size-7 shrink-0 place-items-center rounded-full text-ink-3 hover:bg-white/10 hover:text-ink"><X size={15} aria-hidden /></button>
    </aside>
  );
}
