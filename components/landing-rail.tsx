"use client";

import { Calculator, Globe, Home, ShieldCheck, Store } from "lucide-react";
import { useSyncExternalStore } from "react";

const SECTIONS = [
  { href: "#home", label: "Home", icon: Home },
  { href: "#how", label: "How it works", icon: Calculator },
  { href: "#market", label: "Market", icon: Store },
  { href: "#cheat", label: "Proof", icon: ShieldCheck },
  { href: "#partners", label: "Partners", icon: Globe },
];

function subscribe(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}

export function LandingRail() {
  const section = useSyncExternalStore(subscribe, () => window.location.hash || "#home", () => "#home");
  return (
    <nav aria-label="Page sections" className="nav-rail landing-rail">
      {SECTIONS.map(({ href, label, icon: Icon }) => (
        <a key={href} href={href} aria-label={label} aria-current={section === href ? "location" : undefined} className="nav-rail-item">
          <Icon size={19} strokeWidth={1.9} aria-hidden /><span className="nav-rail-tip" aria-hidden>{label}</span>
        </a>
      ))}
    </nav>
  );
}
