"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bot, ChevronDown, FileCheck2, FlaskConical, ReceiptText, Stamp, Store, Wallet } from "lucide-react";
import { WalletButton } from "./wallet-button";
import { useWallet } from "@/lib/ui/wallet";

const NAV = [
  { href: "/app", label: "Portfolio", icon: Wallet },
  { href: "/app/market", label: "Market", icon: Store },
  { href: "/app/mandate", label: "Mandate", icon: FileCheck2 },
  { href: "/app/agent", label: "Agent", icon: Bot },
  { href: "/app/receipts", label: "Receipts", icon: ReceiptText },
  { href: "/app/eval", label: "Evaluation", icon: FlaskConical },
];

export function WorkspaceHeader() {
  const path = usePathname();
  const { connected } = useWallet();

  return (
    <header className="border-b border-line-soft">
      <a href="#workspace-content" className="sr-only focus:not-sr-only focus:absolute focus:z-20 focus:bg-card focus:p-2">Skip to workspace content</a>
      <div className="flex min-h-[72px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link href="/" className="flex items-center gap-3 rounded-xl">
          <span className="brand-stamp grid size-10 shrink-0 place-items-center rounded-[13px] text-white"><Stamp size={21} aria-hidden /></span>
          <span>
            <span className="block text-[19px] font-semibold leading-tight tracking-tight">Teraan</span>
            <span className="hidden text-[12px] text-ink-3 sm:block">DeFi marketplace</span>
            <span className="block text-[11px] text-amber sm:hidden">Testnet</span>
          </span>
        </Link>
        <div className="flex items-center gap-3">
          <span className="hidden items-center gap-1.5 text-[12px] font-medium text-amber sm:inline-flex" title="Hedera testnet, Unichain Sepolia, and ENS on Sepolia">
            <span className="size-1.5 rounded-full bg-amber" aria-hidden />Testnet
          </span>
          <details className="relative z-10">
            <summary className="flex min-h-10 cursor-pointer list-none items-center gap-2 rounded-full border border-line-soft bg-card px-3 text-[13px] font-semibold hover:border-line [&::-webkit-details-marker]:hidden">
              <Wallet size={16} className="text-blue" aria-hidden />
              {connected ? "Your wallet" : "Demo wallets"}
              <ChevronDown size={14} className="text-ink-3" aria-hidden />
            </summary>
            <div className="wallet-popover"><WalletButton /></div>
          </details>
        </div>
      </div>
      <nav aria-label="Workspace" className="grid grid-cols-3 gap-1 px-3 pb-3 sm:flex sm:flex-wrap sm:gap-2 sm:px-6">
        {NAV.map(({ href, label, icon: Icon }) => (
          <Link key={href} href={href} aria-current={path === href ? "page" : undefined}
            className="app-rail-link flex min-h-11 items-center gap-1.5 rounded-xl px-1.5 text-[12px] font-medium text-ink-2 transition-colors hover:bg-card sm:gap-2 sm:px-4 sm:text-[13px]">
            <Icon size={17} strokeWidth={1.8} className="shrink-0" aria-hidden />
            {label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
