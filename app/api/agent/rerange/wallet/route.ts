// LP range reset from the user's own wallet, one round at a time (see /api/agent/wallet).
import type { RerangePlan } from "@/lib/agent/rerange";
import { checkPlan } from "@/lib/agent/seal";
import { walletRerangeStep, type Sent } from "@/lib/wallet/exec";

export const maxDuration = 120;

export async function POST(request: Request) {
  const { plan, mac, mandateRevision, sent } = (await request.json()) as { plan: RerangePlan & { mandateRevision?: number }; mac: string; mandateRevision?: number; sent?: Sent[] };
  if (!plan || !checkPlan(plan, mac)) return Response.json({ error: "plan was not produced by this server" }, { status: 400 });
  if (plan.mandateRevision !== Number(mandateRevision)) return Response.json({ error: `plan was made under mandate revision ${plan.mandateRevision}, the mandate is now revision ${mandateRevision}; plan again` }, { status: 409 });
  try { return Response.json(await walletRerangeStep(plan, sent ?? [])); }
  catch (e) { return Response.json({ error: String(e).slice(0, 300) }, { status: 500 }); }
}
