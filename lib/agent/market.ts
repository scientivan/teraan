// Market: resolve every listing from ENS at decision time, then filter and pick one seller.
// Rule: active + valid verifier proof + right service + required scenarios + within budget;
// cheapest wins, ties go to faster ETA, then ENS name.
import type { Hex } from "viem";
import { readListing, type ResolvedListing } from "../ens/read";
import { ENS_RESOLVER } from "../sellers/registry";
import type { Mandate, OfferVerdict } from "./types";

import { LISTING_LABELS } from "./market-labels";
import { readText } from "../ens/read";
export { LISTING_LABELS };

// Built-in labels plus the self-service ones listed on teraan.eth.
export async function allLabels(): Promise<string[]> {
  const extra = ((await readText("teraan.eth", "teraan.listings").catch(() => null)) ?? "").split(",").filter((x) => /^[a-z0-9-]+$/.test(x) && !LISTING_LABELS.includes(x));
  return [...LISTING_LABELS, ...extra];
}
export const hbarOf = (price: string) => Number(price.replace(/\s*HBAR$/i, ""));

export async function resolveMarket(): Promise<ResolvedListing[]> {
  const verifier = process.env.ENS_VERIFIER_WALLET as Hex;
  const labels = await allLabels();
  const all = await Promise.all(labels.map((l) => readListing(`${l}.teraan.eth`, verifier, ENS_RESOLVER).catch(() => null)));
  return all.filter((x): x is ResolvedListing => !!x && !!x.service);
}

export const VERIFY_RESERVE_SEC = 20; // time to check the proof and re-quote after an answer arrives

// spentHbar includes reserved (in-flight or unresolved) payments. secondsLeft is the time left
// before the decision deadline; offers whose ETA cannot fit are not bought.
export function chooseSeller(market: ResolvedListing[], service: "stress_test" | "exit_plan", m: Mandate, spentHbar: number, exclude: string[] = [], secondsLeft = Infinity) {
  const verdicts: OfferVerdict[] = [];
  const passing: ResolvedListing[] = [];
  const left = m.serviceBudget.perSessionHbar - spentHbar;
  const preferred = Array.isArray(m.serviceBudget.preferred) ? m.serviceBudget.preferred.filter((n) => typeof n === "string") : [];
  // The owner's favored experts narrow this service only if one of them offers it.
  const onlyChosen = market.some((x) => x.service === service && preferred.includes(x.name));
  for (const l of market.filter((x) => x.service === service)) {
    const price = hbarOf(l.price);
    let reason = "eligible";
    if (exclude.includes(l.name)) reason = "already refused in this decision";
    else if (onlyChosen && !preferred.includes(l.name)) reason = "not one of your favored experts";
    else if (l.status !== "active") reason = `ENS status ${l.status}`;
    else if (!l.proofValid) reason = "verifier proof missing or stale";
    else if (service === "stress_test" && !m.goal.requiredScenarios.every((sc) => l.coverage.scenarios.includes(sc))) reason = `does not cover ${m.goal.requiredScenarios.filter((sc) => !l.coverage.scenarios.includes(sc)).join(", ")}`;
    else if (price > m.serviceBudget.perCallHbar) reason = `price ${price} HBAR > per-call limit ${m.serviceBudget.perCallHbar}`;
    else if (price > left + 1e-9) reason = `price ${price} HBAR > session budget left ${left.toFixed(2)}`;
    else if (l.etaSec + VERIFY_RESERVE_SEC > secondsLeft) reason = `answer in ${l.etaSec} s plus checks would miss the deadline (${Math.max(0, Math.floor(secondsLeft))} s left)`;
    const ok = reason === "eligible";
    verdicts.push({ name: l.name, service: l.service, priceHbar: price, ok, reason });
    if (ok) passing.push(l);
  }
  passing.sort((a, b) => hbarOf(a.price) - hbarOf(b.price) || a.etaSec - b.etaSec || a.name.localeCompare(b.name));
  const chosen = passing[0] ?? null;
  for (const v of verdicts) if (v.ok && chosen && v.name !== chosen.name) v.reason = `eligible but ${chosen.name} is cheaper or faster`;
  if (chosen) verdicts.find((v) => v.name === chosen.name)!.reason = onlyChosen ? "chosen: one of your favored experts" : "chosen: cheapest eligible offer";
  return { chosen, verdicts };
}
