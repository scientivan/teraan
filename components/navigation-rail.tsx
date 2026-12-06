"use client";
// Floating rail outside the window: one round button per route, the current one filled blue.
// Labels appear as a tooltip on hover and focus.
import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV, isCurrent } from "./nav";

export function NavigationRail() {
  const path = usePathname();
  return (
    <nav aria-label="Workspace" className="nav-rail">
      {NAV.map(({ href, label, icon: Icon }, i) => (
        <span key={href} className="contents">
          {i === 4 && <span className="nav-rail-sep" aria-hidden />}
          <Link href={href} aria-label={label} aria-current={isCurrent(path, href) ? "page" : undefined} className="nav-rail-item">
            <Icon size={19} strokeWidth={1.9} aria-hidden />
            <span className="nav-rail-tip" aria-hidden>{label}</span>
          </Link>
        </span>
      ))}
    </nav>
  );
}
