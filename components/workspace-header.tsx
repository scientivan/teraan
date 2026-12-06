"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bot, ChevronDown, FileCheck2, FlaskConical, ReceiptText, Settings2, Stamp, Store, Wallet } from "lucide-react";
import { useEffect, useRef } from "react";
import { NavigationRail } from "./navigation-rail";
import { WalletButton } from "./wallet-button";
import { useWallet } from "@/lib/ui/wallet";
import { short } from "./ui";

const NAV = [
  { href: "/app", label: "Portfolio", icon: Wallet },
  { href: "/app/market", label: "Market", icon: Store },
  { href: "/app/mandate", label: "Mandate", icon: FileCheck2 },
  { href: "/app/agent", label: "Agent", icon: Bot },
  { href: "/app/receipts", label: "Receipts", icon: ReceiptText },
  { href: "/app/eval", label: "Evaluation", compact: "Eval", icon: FlaskConical },
];

export function WorkspaceHeader() {
  const path = usePathname();
  const wallet = useWallet();
  const accountMenu = useRef<HTMLDetailsElement>(null);
  const address = wallet.accounts[0];

  useEffect(() => {
    function dismiss(event: PointerEvent) {
      const menu = accountMenu.current;
      if (menu?.open && event.target instanceof Node && !menu.contains(event.target)) menu.open = false;
    }
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, []);

  return (
    <>
      <a href="#workspace-content" className="sr-only focus:not-sr-only focus:fixed focus:z-40 focus:bg-card focus:p-3">Skip to workspace content</a>
      <NavigationRail items={NAV} label="Workspace" current={path === "/app/sell" ? "/app/market" : path} />
      <header className="workspace-header">
        <Link href="/" className="flex min-w-0 items-center gap-3 rounded-xl">
          <span className="brand-stamp grid size-11 shrink-0 place-items-center rounded-2xl text-white"><Stamp size={24} aria-hidden /></span>
          <span>
            <span className="block text-[19px] font-semibold leading-tight tracking-tight">Teraan</span>
            <span className="flex items-center gap-1.5 text-xs text-ink-3"><span className="size-1.5 rounded-full bg-amber" aria-hidden />Testnet<span className="max-sm:hidden">· DeFi marketplace</span></span>
          </span>
        </Link>
        <div className="flex shrink-0 items-center gap-2">
          <Link href="/app/mandate" aria-label="Mandate settings" title="Mandate settings" className="header-icon"><Settings2 size={18} aria-hidden /></Link>
          <details ref={accountMenu} className="relative z-20" onKeyDown={(event) => {
            if (event.key === "Escape" && event.currentTarget.open) {
              event.currentTarget.open = false;
              event.currentTarget.querySelector("summary")?.focus();
            }
          }}>
            <summary aria-label="Wallet account" className="account-trigger">
              <span className="account-avatar">
                <Wallet size={19} strokeWidth={1.8} aria-hidden />
                <span className="account-status" data-connected={wallet.connected || undefined} aria-hidden />
              </span>
              <span className="hidden text-left sm:block">
                <span className="block text-[13px] font-semibold">{wallet.connected ? "Your wallet" : "Demo wallet"}</span>
                <span className="block text-[11px] text-ink-3">{address ? short(address, 4) : "Account options"}</span>
              </span>
              <ChevronDown size={15} className="text-ink-3" aria-hidden />
            </summary>
            <div className="wallet-popover">
              <WalletButton wallet={wallet} />
              <Link href="/app/receipts" className="account-link" onClick={() => { if (accountMenu.current) accountMenu.current.open = false; }}>
                <ReceiptText size={16} aria-hidden /> Wallet receipts
              </Link>
            </div>
          </details>
        </div>
      </header>
    </>
  );
}
