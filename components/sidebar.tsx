"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bot, FileCheck2, ReceiptText, Store, Wallet, Stamp, FlaskConical } from "lucide-react";
import { WalletButton } from "./wallet-button";

const NAV = [
  { href: "/app", label: "Portfolio", icon: Wallet, text: "Balances and LP" },
  { href: "/app/mandate", label: "Mandate", icon: FileCheck2, text: "Goal and limits" },
  { href: "/app/market", label: "Market", icon: Store, text: "Sellers on ENS" },
  { href: "/app/agent", label: "Agent", icon: Bot, text: "Decide and act" },
  { href: "/app/receipts", label: "Receipts", icon: ReceiptText, text: "Fees and trades" },
  { href: "/app/eval", label: "Evaluation", icon: FlaskConical, text: "60 replayed episodes" },
];

export function Sidebar() {
  const path = usePathname();
  return (
    <aside className="card sticky top-4 flex h-[calc(100vh-2rem)] w-[232px] shrink-0 flex-col p-2 max-lg:static max-lg:h-auto max-lg:w-full">
      <Link href="/" className="flex items-center gap-2.5 rounded-xl px-3 py-3">
        <span className="grid size-9 place-items-center rounded-[10px] bg-blue text-white"><Stamp size={19} strokeWidth={2.2} aria-hidden /></span>
        <span className="text-[18px] font-extrabold tracking-tight">Teraan</span>
      </Link>
      <nav aria-label="App" className="mt-2 flex flex-col gap-1 max-lg:flex-row max-lg:flex-wrap">
        {NAV.map(({ href, label, icon: Icon, text }) => {
          const active = href === "/app" ? path === "/app" : path.startsWith(href);
          return (
            <Link key={href} href={href} aria-current={active ? "page" : undefined}
              className={`flex items-center gap-3 rounded-[10px] px-3 py-2 transition-colors ${active ? "bg-blue text-white" : "text-ink hover:bg-paper"}`}>
              <Icon size={18} strokeWidth={2.1} aria-hidden />
              <span className="flex flex-col leading-tight">
                <span className="text-[14px] font-semibold">{label}</span>
                <span className={`text-[12px] ${active ? "text-white/85" : "text-ink-3"} max-lg:hidden`}>{text}</span>
              </span>
            </Link>
          );
        })}
      </nav>
      <div className="mt-auto max-lg:mt-2"><WalletButton /></div>
      <div className="panel mt-2 flex gap-2.5 p-3 max-lg:hidden">
        <FlaskConical size={16} className="mt-0.5 shrink-0 text-amber" aria-hidden />
        <p className="text-[12.5px] leading-snug text-ink-2"><span className="font-bold text-ink">Testnet demo.</span> Hedera testnet, Unichain Sepolia, and ENS on Sepolia. The seller gate runs in a Phala TDX machine.</p>
      </div>
    </aside>
  );
}
