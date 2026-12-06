"use client";
// Bottom dock that overlaps the window edge: the four steps of a goal as text tabs, the active
// one in a glass pill with a red dot, and a round + that starts a new paid answer listing.
// Below the window, one dot per route shows where you are in the workspace.
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Plus } from "lucide-react";
import { NAV, isCurrent } from "./nav";

export function TabDock() {
  const path = usePathname();
  return (
    <>
      <nav aria-label="Goal steps" className="tab-dock">
        {NAV.filter((n) => n.tab).map(({ href, label }) => (
          <Link key={href} href={href} aria-current={isCurrent(path, href) ? "page" : undefined} className="tab-dock-item">
            {label}<span className="tab-dock-dot" aria-hidden />
          </Link>
        ))}
        <Link href="/app/sell" aria-label="Sell an answer" title="Sell an answer" className="tab-dock-fab"><Plus size={22} strokeWidth={2.2} aria-hidden /></Link>
      </nav>
      <nav aria-label="All pages" className="page-dots">
        {NAV.map(({ href, label }) => (
          <Link key={href} href={href} aria-label={label} title={label} aria-current={isCurrent(path, href) ? "page" : undefined} />
        ))}
      </nav>
    </>
  );
}
