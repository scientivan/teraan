// Public decision log on HCS. Messages carry IDs, verdicts, digests, and public transaction refs
// only: never the mandate, the buyer input, the seller method, or the service output.
import { TopicMessageSubmitTransaction } from "@hashgraph/sdk";
import { clientFor } from "./client";

export type LogEntry = {
  kind: "plan" | "purchase_accepted" | "purchase_rejected" | "swap" | "decision";
  decisionId: string;
  listing?: string;
  version?: string;
  reason?: string;
  digest?: string;
  txIds?: string[];
  [k: string]: unknown;
};

export async function logDecision(entry: LogEntry): Promise<{ topicId: string; sequence: string; txId: string } | null> {
  const topicId = process.env.HCS_TOPIC_ID;
  if (!topicId) return null;
  const { client } = await clientFor("TERAAN");
  try {
    const msg = JSON.stringify({ app: "teraan", at: new Date().toISOString(), ...entry }).slice(0, 1000);
    const tx = await new TopicMessageSubmitTransaction().setTopicId(topicId).setMessage(msg).execute(client);
    const receipt = await tx.getReceipt(client);
    return { topicId, sequence: receipt.topicSequenceNumber?.toString() ?? "", txId: tx.transactionId.toString() };
  } finally {
    client.close();
  }
}
