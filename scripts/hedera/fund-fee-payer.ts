// Sends testnet HBAR from the Teraan account to the CVM's fee payer EVM address. The first
// transfer to an EVM address auto-creates a (hollow) Hedera account for it; the CVM completes it
// with its first signed transaction. The fee payer's key never leaves the CVM.
// Usage: npx tsx scripts/hedera/fund-fee-payer.ts <0xEvmAddress> <hbar>
import { AccountId, Hbar, TransferTransaction } from "@hashgraph/sdk";
import { clientFor, hashscanTx } from "../../lib/hedera/client";
import "../env";

async function main() {
  const [to, amount] = process.argv.slice(2);
  if (!/^0x[0-9a-fA-F]{40}$/.test(to ?? "") || !(Number(amount) > 0 && Number(amount) <= 50)) throw new Error("usage: <0xEvmAddress> <hbar 1-50>");
  const { client, accountId } = await clientFor("TERAAN");
  const tx = await new TransferTransaction()
    .addHbarTransfer(accountId, new Hbar(-Number(amount)))
    .addHbarTransfer(AccountId.fromEvmAddress(0, 0, to), new Hbar(Number(amount)))
    .execute(client);
  const receipt = await tx.getReceipt(client);
  console.log(`${receipt.status} ${amount} HBAR to ${to} ${hashscanTx(tx.transactionId.toString())}`);
  client.close();
}

main().catch((e) => { console.error(e); process.exit(1); });
