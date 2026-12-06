"use client";
// Window header: brand on the left, a goal box in the middle that hands a sentence to the
// mandate drafter, and the wallet on the right.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowUp, ChevronDown, ReceiptText, SlidersHorizontal, Stamp } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { WalletButton } from "./wallet-button";
import { useWallet } from "@/lib/ui/wallet";
import { short } from "./ui";

export const GOAL_DRAFT_KEY = "teraan.goalDraft";

export function WorkspaceHeader() {
  const wallet = useWallet();
  const router = useRouter();
  const menu = useRef<HTMLDetailsElement>(null);
  const [goal, setGoal] = useState("");
  const address = wallet.accounts[0];

  useEffect(() => {
    const dismiss = (e: PointerEvent) => { const m = menu.current; if (m?.open && e.target instanceof Node && !m.contains(e.target)) m.open = false; };
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, []);

  // The sentence travels in sessionStorage, never in the URL.
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!goal.trim()) return;
    sessionStorage.setItem(GOAL_DRAFT_KEY, goal.trim());
    setGoal("");
    router.push("/app/mandate");
    window.dispatchEvent(new Event("teraan-goal-draft"));
  };

  return (
    <header className="workspace-header">
      <a href="#workspace-content" className="sr-only focus:not-sr-only focus:fixed focus:z-50 focus:rounded-xl focus:bg-blue focus:p-3">Skip to content</a>
      <Link href="/" className="brand">
        <span className="brand-mark"><Stamp size={22} strokeWidth={2} aria-hidden /><span className="brand-badge" aria-hidden /></span>
        <span className="min-w-0">
          <span className="block text-[17px] font-semibold leading-tight">Teraan</span>
          <span className="flex items-center gap-1.5 text-[12px] font-medium text-ink-3"><span className="size-1.5 rounded-full bg-amber" aria-hidden />Testnet marketplace</span>
        </span>
      </Link>

      <form onSubmit={submit} className="goal-box" role="search">
        <span className="goal-orb" aria-hidden />
        <label htmlFor="goal-box" className="sr-only">Describe a goal for the agent</label>
        <input id="goal-box" value={goal} onChange={(e) => setGoal(e.target.value)} placeholder="Tell the agent a goal…" autoComplete="off" />
        <button type="submit" aria-label="Draft a mandate from this goal" disabled={!goal.trim()}><ArrowUp size={16} strokeWidth={2.4} aria-hidden /></button>
      </form>

      <div className="flex shrink-0 items-center gap-2.5">
        <Link href="/app/mandate" aria-label="Mandate limits" title="Mandate limits" className="header-icon"><SlidersHorizontal size={18} aria-hidden /></Link>
        <details ref={menu} className="relative z-30" onKeyDown={(e) => { if (e.key === "Escape" && e.currentTarget.open) { e.currentTarget.open = false; e.currentTarget.querySelector("summary")?.focus(); } }}>
          <summary aria-label="Wallet" className="account-trigger">
            <span className="account-avatar">{address ? address.slice(2, 3).toUpperCase() : "D"}<span className="account-status" data-connected={wallet.connected || undefined} aria-hidden /></span>
            <span className="hidden text-left sm:block">
              <span className="block text-[14px] font-medium text-ink-2">{wallet.connected ? "Wallet" : "Demo"} <b className="font-semibold text-ink">{address ? short(address, 3) : "wallets"}</b></span>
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
