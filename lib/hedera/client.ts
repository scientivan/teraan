// Hedera testnet helpers: account lookup through the mirror node and SDK clients per role.
import { AccountId, Client, PrivateKey } from "@hashgraph/sdk";
import { HEDERA_TESTNET } from "../networks";

export type Role = "BUYER" | "SELLER_A" | "SELLER_B" | "TERAAN";

export async function accountIdFor(evmAddress: string): Promise<string> {
  const res = await fetch(`${HEDERA_TESTNET.mirrorNode}/accounts/${evmAddress}`);
  if (!res.ok) throw new Error(`mirror node: no Hedera account for ${evmAddress}`);
  const data = (await res.json()) as { account: string };
  return data.account;
}

export function keyFor(role: Role): PrivateKey {
  const raw = process.env[`${role}_KEY`];
  if (!raw) throw new Error(`Missing ${role}_KEY`);
  return PrivateKey.fromStringECDSA(raw.replace(/^0x/, ""));
}

export async function clientFor(role: Role): Promise<{ client: Client; accountId: AccountId; key: PrivateKey; evm: string }> {
  const evm = process.env[`${role}_WALLET`];
  if (!evm) throw new Error(`Missing ${role}_WALLET`);
  const id = await accountIdFor(evm);
  const key = keyFor(role);
  const accountId = AccountId.fromString(id);
  const client = Client.forTestnet().setOperator(accountId, key);
  return { client, accountId, key, evm };
}

export const hashscanTx = (txId: string) => `https://hashscan.io/testnet/transaction/${txId}`;
export const hashscanTopic = (topicId: string) => `https://hashscan.io/testnet/topic/${topicId}`;
