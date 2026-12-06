"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Brain, ChevronDown, ReceiptText, Stamp, Wallet } from "lucide-react";
import { AskBar } from "./ask-bar";
import { FeeAccount } from "./fee-account";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { NAV, type WorkspaceRole } from "./nav";
import { WalletButton } from "./wallet-button";
import { useWallet } from "@/lib/ui/wallet";
import { short } from "./ui";

const roleKey = "teraan.workspace-role";
const roleEvent = "teraan-workspace-role";
function subscribeRole(notify: () => void) {
  window.addEventListener(roleEvent, notify);
  window.addEventListener("storage", notify);
  return () => {
    window.removeEventListener(roleEvent, notify);
    window.removeEventListener("storage", notify);
  };
}
function preferredRole(): WorkspaceRole {
  return localStorage.getItem(roleKey) === "sell" ? "sell" : "buy";
}

export function WorkspaceHeader() {
  const wallet = useWallet();
  const path = usePathname();
  const router = useRouter();
  const preferred = useSyncExternalStore<WorkspaceRole>(subscribeRole, preferredRole, () => "buy");
  const sellerRoute = path === "/app/sell" || path.startsWith("/app/sell/");
  const buyerRoute = NAV.buy.some(({ href }) => href === path) || ["/app/mandate", "/app/receipts", "/app/eval"].includes(path) || path.startsWith("/app/market/");
  const role = sellerRoute ? "sell" : buyerRoute ? "buy" : preferred;

  function switchRole(next: WorkspaceRole) {
    localStorage.setItem(roleKey, next);
    window.dispatchEvent(new Event(roleEvent));
    if (next !== role) router.push(NAV[next][0].href);
  }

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
        {NAV[role].map(({ href, label, icon: Icon }) => (
          <Link key={href} href={href} aria-current={path === href || ((href === "/app/sell/listings" || href === "/app/market") && path.startsWith(href + "/")) ? "page" : undefined} className="top-nav-item" title={label}>
            <Icon size={17} strokeWidth={2} aria-hidden /><span>{label}</span>
          </Link>
        ))}
      </nav>

      <div className="header-ask"><AskBar role={role} /></div>

      <div className="flex shrink-0 items-center gap-2">
        <div className="role-switch" role="radiogroup" aria-label="Who you are using Teraan as" data-role={role}>
          <span className="role-thumb" aria-hidden />
          <button type="button" role="radio" aria-checked={role === "buy"} onClick={() => switchRole("buy")} title="Your agent buys expert answers for your wallet">
            <Wallet size={16} aria-hidden /><span>Wallet Owner</span>
          </button>
          <button type="button" role="radio" aria-checked={role === "sell"} onClick={() => switchRole("sell")} title="You sell methods that agents pay for">
            <Brain size={16} aria-hidden /><span>Expert</span>
          </button>
        </div>
        <details ref={menu} className="relative z-30" onKeyDown={(e) => { if (e.key === "Escape" && e.currentTarget.open) { e.currentTarget.open = false; e.currentTarget.querySelector("summary")?.focus(); } }}>
          <summary aria-label="Wallet" className="account-trigger">
            <span className="account-avatar">{address ? address.slice(2, 3).toUpperCase() : "D"}<span className="account-status" data-connected={wallet.connected || undefined} aria-hidden /></span>
            <span className="account-text text-left">
              <span className="block text-[12px] font-medium text-ink-3">{wallet.connected ? "Your wallet" : "Not connected"}</span>
              <span className="block text-[13.5px] font-semibold">{address ? short(address, 3) : "Connect"}</span>
            </span>
            <ChevronDown size={16} className="text-ink-3" aria-hidden />
          </summary>
          <div className="wallet-popover">
            <WalletButton wallet={wallet} />
            <FeeAccount />
            <Link href="/app/receipts" className="account-link" onClick={() => { if (menu.current) menu.current.open = false; }}><ReceiptText size={16} aria-hidden />Wallet Receipts</Link>
          </div>
        </details>
      </div>
    </header>
  );
}
