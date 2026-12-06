// Public sealing key of the harness in the Phala CVM. Sellers encrypt their method to it in the
// browser, so the plaintext never reaches Vercel or Teraan.
export async function GET() {
  const base = process.env.CVM_URL;
  if (!base) return Response.json({ error: "CVM_URL is not set" }, { status: 500 });
  const r = await fetch(new URL("/info", base), { cache: "no-store" });
  const j = (await r.json()) as { sealPubKey: string; composeHash: string };
  return Response.json({ sealPubKey: j.sealPubKey, composeHash: j.composeHash });
}
