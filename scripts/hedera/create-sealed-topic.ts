// Creates the topic that stores seller methods sealed to the CVM key (ciphertext only).
// are encrypted (lib/scheduler/store.ts), so the topic holds ciphertext only.
// Usage: npx tsx scripts/hedera/create-schedule-topic.ts   (prints SEALED_TOPIC_ID)
import "../env";
import { TopicCreateTransaction } from "@hashgraph/sdk";
import { clientFor } from "../../lib/hedera/client";

(async () => {
  const { client, key } = await clientFor("TERAAN");
  const tx = await new TopicCreateTransaction().setTopicMemo("teraan sealed seller methods (ciphertext only)").setSubmitKey(key.publicKey).execute(client);
  const r = await tx.getReceipt(client);
  console.log(`SEALED_TOPIC_ID=${r.topicId?.toString()}`);
  client.close();
})();
