// One-time Hedera testnet setup for the demo accounts.
//  1. Seller A, seller B, and Teraan sign their first transaction, which turns the auto-created
//     (hollow) accounts into complete accounts with their ECDSA key on record.
//  2. The buyer associates SaucerSwap testnet USDC (0.0.5449).
//  3. Teraan creates the HCS topic used as the public decision log and posts a hello message.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { Hbar, TokenAssociateTransaction, TopicCreateTransaction, TopicMessageSubmitTransaction, TransferTransaction } from "@hashgraph/sdk";
import { clientFor, hashscanTopic, hashscanTx, type Role } from "../../lib/hedera/client";
import { HEDERA_TESTNET } from "../../lib/networks";
import "../env";

const OUT = "deployments/hedera-testnet.json";
const state: Record<string, unknown> = existsSync(OUT) ? JSON.parse(readFileSync(OUT, "utf8")) : {};
const save = () => { mkdirSync("deployments", { recursive: true }); writeFileSync(OUT, JSON.stringify(state, null, 2) + "\n"); };

async function main() {
  const teraan = await clientFor("TERAAN");
  const accounts: Record<string, string> = {};
  for (const role of ["BUYER", "SELLER_A", "SELLER_B", "TERAAN"] as Role[]) {
    accounts[role] = (await clientFor(role)).accountId.toString();
  }
  state.accounts = accounts;
  console.log("accounts", accounts);

  // 1. Complete hollow accounts by having each one pay for a tiny transfer to the Teraan account.
  state.activation = state.activation ?? {};
  for (const role of ["SELLER_A", "SELLER_B"] as Role[]) {
    if ((state.activation as Record<string, string>)[role]) continue;
    const { client, accountId } = await clientFor(role);
    const tx = await new TransferTransaction()
      .addHbarTransfer(accountId, Hbar.fromTinybars(-1_000_000))
      .addHbarTransfer(teraan.accountId, Hbar.fromTinybars(1_000_000))
      .execute(client);
    await tx.getReceipt(client);
    (state.activation as Record<string, string>)[role] = tx.transactionId.toString();
    console.log(`${role} activated ${hashscanTx(tx.transactionId.toString())}`);
    save();
  }

  // 2. Buyer associates SaucerSwap testnet USDC so it can receive swap output.
  if (!state.buyerUsdcAssociation) {
    const buyer = await clientFor("BUYER");
    try {
      const tx = await new TokenAssociateTransaction()
        .setAccountId(buyer.accountId)
        .setTokenIds([HEDERA_TESTNET.tokens.USDC.id])
        .execute(buyer.client);
      await tx.getReceipt(buyer.client);
      state.buyerUsdcAssociation = tx.transactionId.toString();
      console.log(`buyer associated USDC ${hashscanTx(tx.transactionId.toString())}`);
    } catch (e) {
      if (!String(e).includes("TOKEN_ALREADY_ASSOCIATED")) throw e;
      state.buyerUsdcAssociation = "already associated";
    }
    save();
  }

  // 3. Public decision log. Teraan's first transaction also completes its hollow account.
  if (!state.hcsTopicId) {
    const tx = await new TopicCreateTransaction()
      .setTopicMemo("teraan-decisions: public log of Teraan buy decisions, verdicts, and DeFi actions")
      .setSubmitKey(teraan.key.publicKey)
      .execute(teraan.client);
    const receipt = await tx.getReceipt(teraan.client);
    state.hcsTopicId = receipt.topicId!.toString();
    state.hcsTopicTx = tx.transactionId.toString();
    save();
    console.log(`topic ${state.hcsTopicId} ${hashscanTopic(state.hcsTopicId as string)}`);
  }
  if (!state.hcsHelloTx) {
    const msg = JSON.stringify({ kind: "hello", app: "teraan", note: "decision log initialised", at: new Date().toISOString() });
    const tx = await new TopicMessageSubmitTransaction().setTopicId(state.hcsTopicId as string).setMessage(msg).execute(teraan.client);
    await tx.getReceipt(teraan.client);
    state.hcsHelloTx = tx.transactionId.toString();
    save();
    console.log(`hello message ${hashscanTx(state.hcsHelloTx as string)}`);
  }
  for (const c of [teraan.client]) c.close();
  process.exit(0);
}

main().catch((e) => { console.error(e); process.exit(1); });
