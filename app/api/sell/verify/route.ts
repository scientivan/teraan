// Verifier step for a self-service listing: separate key, checks the records, then writes status
// and proof. Anyone may ask; the verifier decides from what is on ENS and HCS.
import { autoVerify } from "@/lib/ens/publish";

export const maxDuration = 120;

export async function POST(request: Request) {
  const { name } = (await request.json().catch(() => ({}))) as { name?: string };
  if (!name || !/^[a-z0-9][a-z0-9-]{1,30}\.teraan\.eth$/.test(name)) return Response.json({ error: "name must be <label>.teraan.eth" }, { status: 400 });
  try { return Response.json(await autoVerify(name)); }
  catch (e) { return Response.json({ error: String((e as Error).message ?? e).slice(0, 300) }, { status: 500 }); }
}
