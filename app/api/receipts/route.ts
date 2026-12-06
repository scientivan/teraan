// Receipts read live from Teraan's public HCS decision log (Hedera mirror node).
import { connection } from "next/server";
import { HCS_TOPIC, readDecisionLog } from "@/lib/hedera/log-read";

export async function GET() {
  await connection();
  try {
    return Response.json({ topic: HCS_TOPIC, readAt: new Date().toISOString(), decisions: await readDecisionLog() });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "mirror node unavailable" }, { status: 503 });
  }
}
