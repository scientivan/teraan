"use client";
// Navbar: brand, every workspace page as an icon and label, then mandate limits and the wallet.
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, ReceiptText, SlidersHorizontal, Stamp } from "lucide-react";
import { useEffect, useRef } from "react";
import { NAV, isCurrent } from "./nav";
import { WalletButton } from "./wallet-button";
import { useWallet } from "@/lib/ui/wallet";
import { short } from "./ui";

export function WorkspaceHeader() {
  const wallet = useWallet();
  const path = usePathname();
  const menu = useRef<HTMLDetailsElement>(null);
  const address = wallet.accounts[0];

  useEffect(() => {
    const dismiss = (e: PointerEvent) => { const m = menu.current; if (m?.open && e.target instanceof Node && !m.contains(e.target)) m.open = false; };
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, []);

  return (
    <header className="workspace-header">
      <a href="#workspace-content" className="sr-only focus:not-sr-only focus:fixed focus:z-50 focus:rounded-xl focus:bg-blue focus:p-3">Skip to content</a>
      <Link href="/" className="brand">
        <span className="brand-mark"><Stamp size={20} strokeWidth={2} aria-hidden /></span>
        <span className="brand-text">
          <span className="block text-[17px] font-semibold leading-tight">Teraan</span>
          <span className="flex items-center gap-1.5 text-[12px] font-medium text-ink-3"><span className="size-1.5 rounded-full bg-amber" aria-hidden />Testnet</span>
        </span>
      </Link>

      <nav aria-label="Workspace" className="top-nav">
        {NAV.map(({ href, label, icon: Icon }) => (
          <Link key={href} href={href} aria-current={isCurrent(path, href) ? "page" : undefined} className="top-nav-item" title={label}>
            <Icon size={17} strokeWidth={2} aria-hidden /><span>{label}</span>
          </Link>
        ))}
      </nav>

      <div className="flex shrink-0 items-center gap-2">
        <Link href="/app/mandate" aria-label="Mandate limits" title="Mandate limits" className="header-icon"><SlidersHorizontal size={18} aria-hidden /></Link>
        <details ref={menu} className="relative z-30" onKeyDown={(e) => { if (e.key === "Escape" && e.currentTarget.open) { e.currentTarget.open = false; e.currentTarget.querySelector("summary")?.focus(); } }}>
          <summary aria-label="Wallet" className="account-trigger">
            <span className="account-avatar">{address ? address.slice(2, 3).toUpperCase() : "D"}<span className="account-status" data-connected={wallet.connected || undefined} aria-hidden /></span>
            <span className="account-text text-left">
              <span className="block text-[11.5px] font-medium text-ink-3">{wallet.connected ? "Your wallet" : "Not connected"}</span>
              <span className="block text-[13.5px] font-semibold">{address ? short(address, 3) : "Connect"}</span>
            </span>
            <ChevronDown size={16} className="text-ink-3" aria-hidden />
          </summary>
          <div className="wallet-popover">
            <WalletButton wallet={wallet} />
            <Link href="/app/receipts" className="account-link" onClick={() => { if (menu.current) menu.current.open = false; }}><ReceiptText size={16} aria-hidden />Wallet receipts</Link>
          </div>
        </details>
      </div>
    </header>
  );
}
