import { Bot, List, Store, Tag, Wallet } from "lucide-react";

export const NAV = {
  buy: [
    { href: "/app", label: "Portfolio", icon: Wallet },
    { href: "/app/agent", label: "Agent", icon: Bot },
    { href: "/app/market", label: "Market", icon: Store },
  ],
  sell: [
    { href: "/app/sell", label: "Sell a Method", icon: Tag },
    { href: "/app/sell/listings", label: "Your Methods", icon: List },
  ],
} as const;

export type WorkspaceRole = keyof typeof NAV;
