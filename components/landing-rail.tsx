"use client";

import { Calculator, Globe, Home, ShieldCheck, Store } from "lucide-react";
import { useSyncExternalStore } from "react";
import { NavigationRail } from "./navigation-rail";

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
  return <NavigationRail items={SECTIONS} current={section} label="Page sections" />;
}
