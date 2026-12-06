// Scheduled checks over the mandate horizon.
//   create  {mandate, owner?, feeAuth?, intervalMin, passcode?}: needs a signed fee account
//           (checks are paid from the user's own HBAR) or the demo passcode (demo wallets pay).
//   cancel  {id, token}: the token returned by create.
//   list    {ids}: status of the caller's own schedules, without the mandate.
import { randomUUID } from "node:crypto";
import type { Mandate } from "@/lib/agent/types";
import { passcodeOk } from "@/lib/agent/sse";
import { append, cancelToken, state } from "@/lib/scheduler/store";
import { checkAuth, type FeeAuth } from "@/lib/wallet/fee";

export const maxDuration = 60;

export async function POST(request: Request) {
  const b = (await request.json().catch(() => ({}))) as { action?: string; mandate?: Mandate; owner?: { hederaEvm: string; uniWallet: string; tokenId: string }; feeAuth?: FeeAuth; intervalMin?: number; passcode?: string; id?: string; token?: string; ids?: string[] };
  try {
    if (b.action === "create") {
      const auth = await checkAuth(b.feeAuth);
      if (!auth && !passcodeOk(b.passcode)) return Response.json({ error: "open a fee account on the Mandate page first, or use the demo passcode" }, { status: 401 });
      if (!b.mandate?.approvedAt) return Response.json({ error: "confirm the mandate first" }, { status: 400 });
      const intervalMin = Math.min(720, Math.max(15, Math.round(b.intervalMin ?? 60)));
      const id = `sch-${Date.now().toString(36)}-${randomUUID().slice(0, 4)}`;
      const createdAt = new Date().toISOString(), until = new Date(Date.now() + b.mandate.goal.horizonHours * 3600_000).toISOString();
      const seq = await append({ kind: "schedule", id, createdAt, until, intervalMin, mandate: b.mandate, owner: b.owner, feeAuth: auth ?? undefined });
      return Response.json({ id, token: cancelToken(id), until, intervalMin, seq });
    }
    if (b.action === "cancel") {
      if (!b.id || b.token !== cancelToken(b.id)) return Response.json({ error: "wrong cancel token" }, { status: 401 });
      await append({ kind: "cancel", id: b.id, at: new Date().toISOString() });
      return Response.json({ ok: true });
    }
    if (b.action === "list") {
      const ids = new Set((b.ids ?? []).slice(0, 20));
      const all = (await state()).filter((s) => ids.has(s.id));
      return Response.json({ schedules: all.map((s) => ({ id: s.id, createdAt: s.createdAt, until: s.until, intervalMin: s.intervalMin, active: s.active, cancelled: s.cancelled, nextAt: s.nextAt, revision: s.mandate.revision, paidBy: s.feeAuth ? "fee account" : "demo wallets", runs: s.runs.slice(-10) })) });
    }
    return Response.json({ error: "unknown action" }, { status: 400 });
  } catch (e) { return Response.json({ error: String(e).slice(0, 300) }, { status: 500 }); }
}
