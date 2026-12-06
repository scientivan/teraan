"use client";
import { catalogTitle, useMarket } from "@/lib/ui/market";
import { Button } from "./ui";
import { BadgeCheck, Globe } from "lucide-react";

const SERVICE: Record<string, string> = { stress_test: "Stress test", exit_plan: "Exit plan", lp_range: "LP range", debt_repay: "Debt repayment" };

export function LiveMarket() {
  const { data, loading, error, retry } = useMarket();
  const rows = data?.listings ?? (loading ? Array.from({ length: 5 }, () => null) : []);
  return (
    <div className="card p-2">
      <div className="panel divide-y divide-line-soft" aria-busy={loading}>
        {rows.map((l, i) => (
          <div key={l?.name ?? i} className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-0.5 bg-card px-4 py-3 first:rounded-t-xl last:rounded-b-xl sm:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_auto_auto]">
            {l ? (
              <>
                <span className="flex min-w-0 flex-col"><a href={`/app/market/${l.name.replace(/\.teraan\.eth$/, "")}`} className="text-[17px] font-bold wrap-anywhere underline-offset-2 hover:underline">{catalogTitle(l)}</a><span className="text-[13.5px] font-semibold text-ink-3 wrap-anywhere">{l.name}</span></span>
                <span className="text-[15px] font-semibold text-ink-2 max-sm:hidden">{SERVICE[l.service] ?? l.service}</span>
                <span className="text-right text-[15px] font-bold tnum">{l.price}</span>
                {l.status === "active" && l.proofValid && <span className="max-sm:hidden inline-flex items-center gap-1 rounded-full bg-blue-soft px-2.5 py-0.5 text-[13px] font-semibold text-blue-ink"><BadgeCheck size={14} aria-hidden />Verified</span>}
              </>
            ) : <span className="h-6 w-full animate-pulse rounded bg-paper" />}
          </div>
        ))}
      </div>
      <div className="flex items-center gap-3 px-3 pb-2 pt-3">
        <Globe size={18} className="text-blue" aria-hidden />
        <p className="text-[15px] text-ink-2" role="status">{error
          ? "Could not read listings from ENS on Sepolia."
          : data ? `${data.listings.length} listings read from ENS on Sepolia at ${new Date(data.resolvedAt).toLocaleTimeString()}.`
          : "Reading listings from ENS on Sepolia…"}</p>
        {error && <Button kind="ghost" onClick={retry}>Try again</Button>}
      </div>
    </div>
  );
}
