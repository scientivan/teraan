// Executes an approved loan repayment plan that this server produced.
import { executeRepay, type RepayPlan } from "@/lib/agent/repay";
import { checkPlan } from "@/lib/agent/seal";
import { passcodeOk, sseResponse } from "@/lib/agent/sse";

export const maxDuration = 300;

export async function POST(request: Request) {
  const { plan, mac, passcode, mandateRevision } = (await request.json()) as { plan: RepayPlan & { mandateRevision?: number }; mac: string; passcode?: string; mandateRevision?: number };
  if (!passcodeOk(passcode)) return Response.json({ error: "wrong or missing demo passcode" }, { status: 401 });
  if (!plan || !checkPlan(plan, mac)) return Response.json({ error: "plan was not produced by this server" }, { status: 400 });
  if (plan.mandateRevision !== Number(mandateRevision)) return Response.json({ error: `plan was made under mandate revision ${plan.mandateRevision}, the mandate is now revision ${mandateRevision}; run the agent again` }, { status: 409 });
  return sseResponse(async (send) => { send("result", await executeRepay(plan, (e) => send("step", e))); });
}
