// Read Teraan's public decision log back from the Hedera mirror node and group it per decision.
// The log holds IDs, verdicts and public transaction refs only, never a wallet address, so these
// receipts are the whole market's history, not one wallet's.
export const HCS_TOPIC = process.env.HCS_TOPIC_ID ?? "0.0.11750452";
const MIRROR = "https://testnet.mirrornode.hedera.com";

export type ChainPurchase = { listing: string; version?: string; accepted: boolean; reason?: string; tx?: string; paidHbar?: number; payTo?: string; seq: number; at: string };
export type ChainStep = { reason?: string; txs: { id: string; url: string; chain: "hedera" | "unichain" }[]; seq: number; at: string };
export type ChainDecision = {
  id: string;
  kind: "agent" | "repay" | "rerange" | "direct";
  firstAt: string;
  lastAt: string;
  plan?: { label: string; seq: number; feesHbar?: number; peak?: number; residual?: number };
  purchases: ChainPurchase[];
  steps: ChainStep[];
  feesHbar: number;
};

type Raw = { app?: string; at?: string; kind?: string; decisionId?: string; listing?: string; version?: string; reason?: string; txIds?: string[]; feesHbar?: number; peak?: number; residual?: number };

const txLink = (id: string) => id.startsWith("0x")
  ? { id, chain: "unichain" as const, url: `https://sepolia.uniscan.xyz/tx/${id}` }
  : { id, chain: "hedera" as const, url: `https://hashscan.io/testnet/transaction/${id}` };

const kindOf = (id: string): ChainDecision["kind"] =>
  id.startsWith("repay-") ? "repay" : id.startsWith("rerange-") ? "rerange" : id.startsWith("buy-") ? "direct" : "agent";

// What a settled purchase actually paid, read from the transfer itself: the largest HBAR credit to a
// regular account (system accounts below 0.0.1000 collect network fees). Settled transfers never
// change, so each one is fetched once per server instance.
const paidCache = new Map<string, { hbar: number; to: string } | null>();
async function paidBy(tx: string) {
  if (paidCache.has(tx)) return paidCache.get(tx)!;
  const id = tx.replace(/@(\d+)\.(\d+)$/, "-$1-$2");
  let out: { hbar: number; to: string } | null = null;
  try {
    const r = await fetch(`${MIRROR}/api/v1/transactions/${id}`, { cache: "no-store" });
    if (r.ok) {
      const t = (await r.json() as { transactions: { result: string; transfers: { account: string; amount: number }[] }[] }).transactions[0];
      const credit = t?.result === "SUCCESS" ? t.transfers.filter((x) => x.amount > 0 && Number(x.account.split(".")[2]) >= 1000).sort((a, b) => b.amount - a.amount)[0] : undefined;
      if (credit) out = { hbar: credit.amount / 1e8, to: credit.account };
      paidCache.set(tx, out);
    }
  } catch { /* leave uncached, try again next read */ }
  return out;
}

const evmCache = new Map<string, string | null>();
async function hederaTimestamp(hash: string) {
  if (evmCache.has(hash)) return evmCache.get(hash)!;
  try {
    const r = await fetch(`${MIRROR}/api/v1/contracts/results/${hash}`, { cache: "no-store" });
    const ts = r.ok ? ((await r.json()) as { timestamp?: string }).timestamp ?? null : null;
    if (r.ok || r.status === 404) evmCache.set(hash, ts);
    return ts;
  } catch { return null; }
}

export async function readDecisionLog(max = 500): Promise<ChainDecision[]> {
  const rows: { seq: number; at: string; m: Raw }[] = [];
  let url: string | null = `${MIRROR}/api/v1/topics/${HCS_TOPIC}/messages?limit=100&order=desc`;
  while (url && rows.length < max) {
    const res: Response = await fetch(url, { cache: "no-store" });
    if (!res.ok) throw new Error(`mirror node ${res.status}`);
    const page = await res.json() as { messages: { sequence_number: number; consensus_timestamp: string; message: string }[]; links?: { next?: string | null } };
    for (const msg of page.messages) {
      try {
        const m = JSON.parse(Buffer.from(msg.message, "base64").toString("utf8")) as Raw;
        if (m.app !== "teraan" || !m.decisionId) continue;
        rows.push({ seq: msg.sequence_number, at: m.at ?? new Date(Number(msg.consensus_timestamp.split(".")[0]) * 1000).toISOString(), m });
      } catch { /* not a Teraan JSON message */ }
    }
    url = page.links?.next ? `${MIRROR}${page.links.next}` : null;
  }
  const byId = new Map<string, ChainDecision>();
  for (const { seq, at, m } of rows.reverse()) {
    const id = m.decisionId!;
    const d = byId.get(id) ?? { id, kind: kindOf(id), firstAt: at, lastAt: at, purchases: [], steps: [], feesHbar: 0 };
    d.lastAt = at;
    if (m.kind === "purchase_accepted" || m.kind === "purchase_rejected") {
      d.purchases.push({ listing: m.listing ?? "unknown", version: m.version, accepted: m.kind === "purchase_accepted", reason: m.reason, tx: m.txIds?.[0], seq, at });
    } else if (m.kind === "plan" || m.kind === "decision") {
      d.plan = { label: (m.reason ?? "").replace(/^act: /, ""), seq, feesHbar: m.feesHbar, peak: m.peak, residual: m.residual };
    } else if (m.kind === "swap") {
      d.steps.push({ reason: m.reason, txs: (m.txIds ?? []).map(txLink), seq, at });
    }
    byId.set(id, d);
  }
  const decisions = [...byId.values()];
  // A SaucerSwap step on Hedera also logs a 0x EVM hash, which would otherwise read as a Unichain
  // transaction. Ask the mirror node: a hash it knows is a Hedera transaction.
  await Promise.all(decisions.flatMap((d) => d.steps.filter((s) => /hedera/.test(s.reason ?? "")).flatMap((s) => s.txs.map(async (t, i) => {
    if (t.chain !== "unichain") return;
    const ts = await hederaTimestamp(t.id);
    if (ts) s.txs[i] = { id: t.id, chain: "hedera", url: `https://hashscan.io/testnet/transaction/${ts}` };
  }))));
  await Promise.all(decisions.flatMap((d) => d.purchases.filter((p) => p.accepted && p.tx && !p.tx.startsWith("0x")).map(async (p) => {
    const paid = await paidBy(p.tx!);
    if (paid) { p.paidHbar = paid.hbar; p.payTo = paid.to; }
  })));
  for (const d of decisions) {
    const paid = d.purchases.reduce((a, p) => a + (p.paidHbar ?? 0), 0);
    d.feesHbar = Math.round((paid || d.plan?.feesHbar || 0) * 1e4) / 1e4;
  }
  return decisions.sort((a, b) => b.lastAt.localeCompare(a.lastAt));
}
