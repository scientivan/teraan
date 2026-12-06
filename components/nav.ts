import { Bot, FileCheck2, FlaskConical, ReceiptText, Store, Tag, Wallet, type LucideIcon } from "lucide-react";

// Every workspace route, in the order of the user's flow. The rail shows all of them; the
// bottom tab bar shows the four steps of one goal (see what you hold, set limits, run, check).
export type NavItem = { href: string; label: string; icon: LucideIcon; tab?: boolean };
export const NAV: NavItem[] = [
  { href: "/app", label: "Portfolio", icon: Wallet, tab: true },
  { href: "/app/mandate", label: "Mandate", icon: FileCheck2, tab: true },
  { href: "/app/agent", label: "Agent", icon: Bot, tab: true },
  { href: "/app/receipts", label: "Receipts", icon: ReceiptText, tab: true },
  { href: "/app/market", label: "Market", icon: Store },
  { href: "/app/sell", label: "Sell", icon: Tag },
  { href: "/app/eval", label: "Evaluation", icon: FlaskConical },
];
export const isCurrent = (path: string, href: string) => (href === "/app" ? path === "/app" : path.startsWith(href));
