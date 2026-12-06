// Wallet execution, one round at a time: the browser posts the hashes it has sent, the server
// checks them on chain and returns the next transactions for the user's wallet to sign, or the
// finished execution. The server holds no key for the user's wallet.
import { checkDecision } from "@/lib/agent/seal";
import type { Decision } from "@/lib/agent/types";
import { walletStep, type Sent } from "@/lib/wallet/exec";

export const maxDuration = 120;

export async function POST(request: Request) {
  const { decision, mac, approvedRevision, sent } = (await request.json()) as { decision: Decision; mac: string; approvedRevision: number; sent?: Sent[] };
  if (!decision || !checkDecision(decision, mac)) return Response.json({ error: "decision was not produced by this server" }, { status: 400 });
  if (!decision.snapshot.unichain.wallet) return Response.json({ error: "decision has no wallet owner" }, { status: 400 });
  try { return Response.json(await walletStep(decision, Number(approvedRevision), sent ?? [])); }
  catch (e) { return Response.json({ error: String(e).slice(0, 300) }, { status: 500 }); }
}
