// Executes an approved LP range plan that this server produced.
import { executeRerange, type RerangePlan } from "@/lib/agent/rerange";
import { checkPlan } from "@/lib/agent/seal";
import { passcodeOk, sseResponse } from "@/lib/agent/sse";

export const maxDuration = 300;

export async function POST(request: Request) {
  const { plan, mac, passcode } = (await request.json()) as { plan: RerangePlan; mac: string; passcode?: string };
  if (!passcodeOk(passcode)) return Response.json({ error: "wrong or missing demo passcode" }, { status: 401 });
  if (!plan || !checkPlan(plan, mac)) return Response.json({ error: "plan was not produced by this server" }, { status: 400 });
  return sseResponse(async (send) => { send("result", await executeRerange(plan, (e) => send("step", e))); });
}
