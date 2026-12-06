// Cron entry point. Called every 15 minutes by .github/workflows/scheduler.yml with the shared
// secret; runs at most three due checks per call.
import { runDue } from "@/lib/scheduler/run";

export const maxDuration = 300;

export async function POST(request: Request) {
  const secret = process.env.SCHEDULER_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) return Response.json({ error: "unauthorised" }, { status: 401 });
  try { return Response.json(await runDue(new URL(request.url).origin)); }
  catch (e) { return Response.json({ error: String(e).slice(0, 300) }, { status: 500 }); }
}
export const GET = POST;
