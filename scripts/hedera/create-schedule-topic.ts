// Creates the private schedule store: an HCS topic only the Teraan key can write to. Messages on it
// are encrypted (lib/scheduler/store.ts), so the topic holds ciphertext only.
// Usage: npx tsx scripts/hedera/create-schedule-topic.ts   (prints SCHEDULE_TOPIC_ID)
import "../env";
import { TopicCreateTransaction } from "@hashgraph/sdk";
import { clientFor } from "../../lib/hedera/client";

(async () => {
  const { client, key } = await clientFor("TERAAN");
  const tx = await new TopicCreateTransaction().setTopicMemo("teraan schedules (encrypted)").setSubmitKey(key.publicKey).execute(client);
  const r = await tx.getReceipt(client);
  console.log(`SCHEDULE_TOPIC_ID=${r.topicId?.toString()}`);
  client.close();
})();
