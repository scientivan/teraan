// One scheduled check: the same decide() the Agent page runs, paid from the schedule's fee account.
// Trades are never sent from here. A plan that needs action waits for the user on the Agent page.
import { isAddress, type Hex } from "viem";
import { decide } from "../agent/decide";
import { feePayer } from "../wallet/fee";
import { append, state, type ScheduleState } from "./store";

export async function runDue(baseUrl: string, max = 3, now = Date.now()) {
  const due = (await state(now)).filter((s) => s.active && s.nextAt && Date.parse(s.nextAt) <= now + 30_000).slice(0, max);
  const done: { id: string; outcome: string }[] = [];
  for (const s of due) done.push(await runOne(s, baseUrl));
  return { checked: due.length, done };
}

async function runOne(s: ScheduleState, baseUrl: string) {
  const o = s.owner && isAddress(s.owner.hederaEvm) && isAddress(s.owner.uniWallet) ? { hederaEvm: s.owner.hederaEvm as Hex, uniWallet: s.owner.uniWallet as Hex, tokenId: BigInt(s.owner.tokenId) } : undefined;
  try {
    const fp = s.feeAuth ? await feePayer(s.feeAuth) : null;
    const mandate = structuredClone(s.mandate);
    if (fp && fp.balanceHbar < mandate.serviceBudget.perSessionHbar) mandate.serviceBudget.perSessionHbar = Math.max(0, fp.balanceHbar - 0.05);
    const payer = fp ? { accountId: fp.accountId, key: fp.key, label: `the schedule's fee account (${fp.balanceHbar.toFixed(2)} HBAR)` } : undefined;
    const d = await decide({ mandate, owner: o, payer, baseUrl });
    const summary = d.outcome === "hold" ? (d.planAfter.label || "no action needed") : d.narrative;
    await append({ kind: "run", id: s.id, at: new Date().toISOString(), outcome: d.outcome, summary: String(summary).slice(0, 280), feesHbar: d.feesPaidHbar, hcs: d.hcs.map((h) => h.seq) });
    return { id: s.id, outcome: d.outcome };
  } catch (e) {
    await append({ kind: "run", id: s.id, at: new Date().toISOString(), outcome: "error", summary: String(e).slice(0, 280), feesHbar: 0 }).catch(() => {});
    return { id: s.id, outcome: "error" };
  }
}
