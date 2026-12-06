// Forwarding to the harness that runs inside the Phala CVM (TEE_MODE=cvm).
// Vercel holds nothing secret here: the method blobs are sealed to the CVM's key and the CVM
// re-checks everything (ENS listing, payment, evidence) before it settles.
import sealedCvm from "../../tee/harness/sealed.cvm.json";
import type { SealedForCvm } from "../harness/run";

export const cvmEnabled = () => process.env.TEE_MODE === "cvm";

// Built-in methods ship sealed in the repo; self-service ones are fetched from the HCS reference
// on their ENS listing. Either way the blob is ciphertext only, and the CVM checks its hash.
export async function sealedForCvm(name: string): Promise<SealedForCvm | undefined> {
  const builtin = (sealedCvm as { methods: Record<string, SealedForCvm> }).methods[name];
  if (builtin) return builtin;
  const { readText } = await import("../ens/read");
  const { fetchSealed } = await import("../ens/publish");
  const ref = await readText(`${name}.teraan.eth`, "teraan.sealed_ref").catch(() => null);
  return ref ? ((await fetchSealed(ref)) as SealedForCvm | null) ?? undefined : undefined;
}

export async function forwardToCvm(path: string, body: unknown, paymentHeader: string | null): Promise<Response> {
  const base = process.env.CVM_URL;
  if (!base) return Response.json({ error: "TEE_MODE=cvm needs CVM_URL" }, { status: 500 });
  const headers: Record<string, string> = { "content-type": "application/json" };
  if (paymentHeader) headers["PAYMENT-SIGNATURE"] = paymentHeader;
  const r = await fetch(new URL(path, base), { method: "POST", headers, body: JSON.stringify(body), signal: AbortSignal.timeout(55_000) });
  const out = new Headers({ "content-type": "application/json" });
  for (const h of ["PAYMENT-REQUIRED", "PAYMENT-RESPONSE"]) { const v = r.headers.get(h); if (v) out.set(h, v); }
  return new Response(await r.text(), { status: r.status, headers: out });
}
