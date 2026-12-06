// Schedules live on a private HCS topic (only the Teraan key can submit) as encrypted messages.
// That gives durable storage without a database: the cron tick reads the topic from the mirror
// node, decrypts, and rebuilds the current state. Records are append-only:
//   schedule  a mandate to check every intervalMin minutes until the horizon ends
//   run       the outcome of one scheduled check
//   cancel    stop a schedule
import { TopicMessageSubmitTransaction } from "@hashgraph/sdk";
import { gcm } from "@noble/ciphers/aes.js";
import { hkdf } from "@noble/hashes/hkdf.js";
import { sha256 } from "@noble/hashes/sha2.js";
import { hmac } from "@noble/hashes/hmac.js";
import { bytesToHex, hexToBytes, randomBytes, utf8ToBytes } from "@noble/hashes/utils.js";
import type { Mandate } from "../agent/types";
import { clientFor } from "../hedera/client";
import { HEDERA_TESTNET } from "../networks";
import type { FeeAuth } from "../wallet/fee";

export type ScheduleRec = {
  kind: "schedule"; id: string; createdAt: string; until: string; intervalMin: number;
  mandate: Mandate; owner?: { hederaEvm: string; uniWallet: string; tokenId: string }; feeAuth?: FeeAuth;
};
export type RunRec = { kind: "run"; id: string; at: string; outcome: string; summary: string; feesHbar: number; hcs?: string[] };
export type CancelRec = { kind: "cancel"; id: string; at: string };
type Rec = ScheduleRec | RunRec | CancelRec;

const topic = () => { const t = process.env.SCHEDULE_TOPIC_ID; if (!t) throw new Error("Missing SCHEDULE_TOPIC_ID"); return t; };
function secret() {
  const k = process.env.SCHEDULER_SECRET; if (!k) throw new Error("Missing SCHEDULER_SECRET");
  return utf8ToBytes(k);
}
const encKey = () => hkdf(sha256, secret(), undefined, utf8ToBytes("teraan/schedule/enc/v1"), 32);

// Token that lets the browser that created a schedule cancel it, without storing anything.
export const cancelToken = (id: string) => bytesToHex(hmac(sha256, secret(), utf8ToBytes(`cancel/${id}`))).slice(0, 32);

function seal(r: Rec) {
  const nonce = randomBytes(12);
  return "tsch1." + bytesToHex(nonce) + "." + Buffer.from(gcm(encKey(), nonce).encrypt(utf8ToBytes(JSON.stringify(r)))).toString("base64");
}
function open(s: string): Rec | null {
  const [tag, n, c] = s.split(".");
  if (tag !== "tsch1" || !n || !c) return null;
  try { return JSON.parse(new TextDecoder().decode(gcm(encKey(), hexToBytes(n)).decrypt(Buffer.from(c, "base64")))) as Rec; } catch { return null; }
}

export async function append(r: Rec) {
  const { client } = await clientFor("TERAAN");
  try {
    const tx = await new TopicMessageSubmitTransaction().setTopicId(topic()).setMessage(seal(r)).setMaxChunks(20).execute(client);
    const receipt = await tx.getReceipt(client);
    return receipt.topicSequenceNumber?.toString() ?? "";
  } finally { client.close(); }
}

type MirrorMsg = { message: string; sequence_number: number; chunk_info?: { initial_transaction_id: { account_id: string; transaction_valid_start: string; nonce?: number }; number: number; total: number } };

// Reads every message, joining chunked ones, oldest first.
export async function readAll(): Promise<Rec[]> {
  const out: Rec[] = [];
  const parts = new Map<string, { total: number; got: Map<number, string> }>();
  let url: string | null = `${HEDERA_TESTNET.mirrorNode}/topics/${topic()}/messages?limit=100&order=asc`;
  while (url) {
    const r = await fetch(url, { cache: "no-store" });
    if (!r.ok) break;
    const j = (await r.json()) as { messages: MirrorMsg[]; links?: { next?: string | null } };
    for (const m of j.messages) {
      const text = Buffer.from(m.message, "base64").toString("utf8");
      const ci = m.chunk_info;
      if (!ci || ci.total === 1) { const rec = open(text); if (rec) out.push(rec); continue; }
      const k = `${ci.initial_transaction_id.account_id}@${ci.initial_transaction_id.transaction_valid_start}`;
      const e = parts.get(k) ?? { total: ci.total, got: new Map() };
      e.got.set(ci.number, text); parts.set(k, e);
      if (e.got.size === e.total) { const rec = open(Array.from({ length: e.total }, (_, i) => e.got.get(i + 1)).join("")); if (rec) out.push(rec); parts.delete(k); }
    }
    url = j.links?.next ? new URL(j.links.next, HEDERA_TESTNET.mirrorNode.replace(/\/api\/v1$/, "")).toString() : null;
  }
  return out;
}

export type ScheduleState = ScheduleRec & { cancelled: boolean; runs: RunRec[]; active: boolean; nextAt: string | null };
export async function state(now = Date.now()): Promise<ScheduleState[]> {
  const recs = await readAll();
  const m = new Map<string, ScheduleState>();
  for (const r of recs) {
    if (r.kind === "schedule") m.set(r.id, { ...r, cancelled: false, runs: [], active: true, nextAt: null });
    const s = m.get(r.id); if (!s) continue;
    if (r.kind === "cancel") s.cancelled = true;
    if (r.kind === "run") s.runs.push(r);
  }
  for (const s of m.values()) {
    s.active = !s.cancelled && now < Date.parse(s.until);
    const last = s.runs.length ? Date.parse(s.runs[s.runs.length - 1].at) : Date.parse(s.createdAt) - s.intervalMin * 60_000;
    s.nextAt = s.active ? new Date(Math.max(now, last + s.intervalMin * 60_000)).toISOString() : null;
  }
  return [...m.values()];
}
