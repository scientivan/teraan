// Fee account for a connected wallet. POST {auth, action}: "status" (address and balance) or
// "refund" (send unspent HBAR back to the owner). The signed authorisation is required for both.
import { checkAuth, feeStatus, refund, type FeeAuth } from "@/lib/wallet/fee";

export const maxDuration = 60;

export async function POST(request: Request) {
  const { auth, action } = (await request.json().catch(() => ({}))) as { auth?: FeeAuth; action?: string };
  const a = await checkAuth(auth);
  if (!a) return Response.json({ error: "missing or invalid fee authorisation signature" }, { status: 401 });
  try {
    if (action === "refund") return Response.json(await refund(a));
    return Response.json(await feeStatus(a));
  } catch (e) { return Response.json({ error: String(e).slice(0, 300) }, { status: 500 }); }
}
