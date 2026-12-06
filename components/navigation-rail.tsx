"use client";

import { ChevronLeft, ChevronRight, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { useId, useState } from "react";

type RailItem = { href: string; label: string; icon: LucideIcon };

export function NavigationRail({ items, current, label }: {
  items: RailItem[];
  current?: string;
  label: string;
}) {
  const [expanded, setExpanded] = useState(false);
  const listId = useId();

  return (
    <aside className="nav-rail" data-expanded={expanded || undefined}>
      <nav aria-label={label} className="nav-rail-surface">
        <div id={listId} className="nav-rail-list">
          {items.map(({ href, label: name, icon: Icon }) => {
            const fragment = href.startsWith("#");
            const Control = fragment ? "a" : Link;
            const currentLocation = current === href ? (fragment ? "location" : "page") : undefined;
            return (
              <Control key={href} href={href} aria-label={name} title={name} aria-current={currentLocation} onClick={() => {
                if (window.matchMedia("(max-width: 639px)").matches) setExpanded(false);
              }}>
                <Icon size={19} strokeWidth={1.85} className="shrink-0" aria-hidden />
                <span className="nav-rail-label">{name}</span>
              </Control>
            );
          })}
        </div>
        <button type="button" className="nav-rail-expand" aria-label={expanded ? "Collapse sidebar" : "Expand sidebar"}
          aria-controls={listId} aria-expanded={expanded} onClick={() => setExpanded((value) => !value)}>
          {expanded ? <ChevronLeft size={17} aria-hidden /> : <ChevronRight size={17} aria-hidden />}
        </button>
      </nav>
    </aside>
  );
}
