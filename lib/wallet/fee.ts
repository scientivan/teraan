// Fee account per user and mandate: the user's own wallet funds it, x402 payments are signed from it.
//
// Why not sign x402 in MetaMask directly: the x402 Hedera "exact" scheme needs a native Hedera
// transfer signed by the payer, which the facilitator co-signs only after the proof checks pass.
// MetaMask signs EVM transactions and prefixed messages, never raw Hedera transaction bytes, so it
// cannot produce that signature. Instead the user (1) signs a message that authorises a fee account
// for one mandate and (2) sends HBAR to it from their wallet. The account key is derived on the
// server from that authorisation, so no key is stored, and leftover HBAR can be returned at any time,
// always to the user's own Hedera account.
import { AccountId, Client, Hbar, PrivateKey, TransferTransaction } from "@hashgraph/sdk";
import { hmac } from "@noble/hashes/hmac.js";
import { sha256 } from "@noble/hashes/sha2.js";
import { bytesToHex, utf8ToBytes } from "@noble/hashes/utils.js";
import { isAddress, verifyMessage, type Hex } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { HEDERA_TESTNET } from "../networks";

export type FeeAuth = { owner: string; mandateId: string; signature: string };

export const feeMessage = (owner: string, mandateId: string) =>
  `Teraan: open a fee account for mandate ${mandateId}, owned by ${owner.toLowerCase()}. ` +
  `Expert answers for this mandate are paid from it. Unspent HBAR returns to this address.`;

export async function checkAuth(a: FeeAuth | undefined): Promise<FeeAuth | null> {
  if (!a || !isAddress(a.owner) || !/^[\w-]{1,64}$/.test(a.mandateId) || !/^0x[0-9a-f]+$/i.test(a.signature)) return null;
  const ok = await verifyMessage({ address: a.owner as Hex, message: feeMessage(a.owner, a.mandateId), signature: a.signature as Hex }).catch(() => false);
  return ok ? a : null;
}

function secret() {
  const k = process.env.FEE_ACCOUNT_SECRET || process.env.BUYER_KEY;
  if (!k) throw new Error("Missing FEE_ACCOUNT_SECRET");
  return utf8ToBytes(`teraan/fee-account/v1/${k}`);
}

export function feeKey(a: FeeAuth) {
  const raw = bytesToHex(hmac(sha256, secret(), utf8ToBytes(`${a.owner.toLowerCase()}/${a.mandateId}`)));
  return { hex: raw, evm: privateKeyToAccount(`0x${raw}`).address as Hex, sdk: PrivateKey.fromStringECDSA(raw) };
}

type Mirror = { account?: string; balance?: { balance: number }; key?: { key?: string } | null };
async function mirror(evm: string): Promise<Mirror | null> {
  const r = await fetch(`${HEDERA_TESTNET.mirrorNode}/accounts/${evm}`, { cache: "no-store" });
  return r.ok ? ((await r.json()) as Mirror) : null;
}

export async function feeStatus(a: FeeAuth) {
  const k = feeKey(a), m = await mirror(k.evm);
  return { evm: k.evm, accountId: m?.account ?? null, balanceHbar: (m?.balance?.balance ?? 0) / 1e8, hollow: !!m?.account && !m?.key?.key };
}

// HBAR sent to a new EVM address creates a "hollow" account with no key yet. It becomes a normal
// account the first time it pays for a transaction with its key, which the x402 facilitator needs
// (it checks the payer's key on the mirror node). One tinybar to the owner does that.
async function complete(a: FeeAuth, accountId: string) {
  const k = feeKey(a), client = Client.forTestnet().setOperator(AccountId.fromString(accountId), k.sdk);
  const to = await mirror(a.owner);
  if (!to?.account) throw new Error("the owner has no Hedera account yet");
  const tx = await new TransferTransaction().addHbarTransfer(accountId, Hbar.fromTinybars(-1)).addHbarTransfer(to.account, Hbar.fromTinybars(1)).execute(client);
  await tx.getReceipt(client);
  client.close();
}

// The payer x402 purchases use: account ID and key. Completes the account first when needed.
export async function feePayer(a: FeeAuth): Promise<{ accountId: string; key: string; balanceHbar: number }> {
  const st = await feeStatus(a);
  if (!st.accountId) throw new Error(`fee account ${st.evm} is not funded yet; send HBAR to it from your wallet`);
  if (st.hollow) { await complete(a, st.accountId); await new Promise((r) => setTimeout(r, 4000)); }
  return { accountId: st.accountId, key: feeKey(a).hex, balanceHbar: st.balanceHbar };
}

// Sends everything except a small network-fee reserve back to the owner's Hedera account.
export async function refund(a: FeeAuth) {
  const st = await feeStatus(a);
  if (!st.accountId) return { refundedHbar: 0, txId: null as string | null };
  if (st.hollow) await complete(a, st.accountId);
  const to = await mirror(a.owner);
  if (!to?.account) throw new Error("the owner has no Hedera account");
  const now = await feeStatus(a);
  const tiny = Math.floor(now.balanceHbar * 1e8) - 1_000_000; // keep 0.01 HBAR for the transfer fee
  if (tiny <= 0) return { refundedHbar: 0, txId: null };
  const k = feeKey(a), client = Client.forTestnet().setOperator(AccountId.fromString(st.accountId), k.sdk);
  const tx = await new TransferTransaction().addHbarTransfer(st.accountId, Hbar.fromTinybars(-tiny)).addHbarTransfer(to.account, Hbar.fromTinybars(tiny)).execute(client);
  await tx.getReceipt(client);
  client.close();
  return { refundedHbar: tiny / 1e8, txId: tx.transactionId.toString() };
}
