"use client";

import { useEffect, useState } from "react";
import type { CatalogListing } from "@/lib/ens/read";

type Catalog = { resolvedAt: string; listings: CatalogListing[] };

export function useMarket(enabled = true) {
  const [data, setData] = useState<Catalog | null>(null);
  const [revision, setRevision] = useState(0);
  const [resolved, setResolved] = useState<{ revision: number; error?: string }>();
  const loading = enabled && resolved?.revision !== revision;

  useEffect(() => {
    if (!enabled) return;
    const abort = new AbortController();
    fetch("/api/market", { signal: abort.signal })
      .then(async (r) => {
        if (!r.ok) throw new Error("ENS listings are unavailable. Try reading them again.");
        return r.json() as Promise<Catalog>;
      })
      .then((catalog) => {
        if (abort.signal.aborted) return;
        setData(catalog);
        setResolved({ revision });
      })
      .catch(() => {
        if (!abort.signal.aborted) setResolved({ revision, error: "ENS listings are unavailable. Try reading them again." });
      });
    return () => abort.abort();
  }, [enabled, revision]);

  return { data, loading, error: loading ? undefined : resolved?.error, retry: () => setRevision((value) => value + 1) };
}

export function catalogTitle(listing: CatalogListing) {
  return listing.title?.trim() || listing.name.replace(/\.teraan\.eth$/, "");
}

export function catalogDescription(listing: CatalogListing): string {
  if (listing.description?.trim()) return listing.description;
  try {
    const summary: unknown = JSON.parse(listing.context)?.summary;
    return typeof summary === "string" ? summary : "";
  } catch {
    return "";
  }
}
