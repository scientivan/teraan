// Buyer-side x402 client: turns a 402 PaymentRequired into a signed Hedera transfer payload.
// The facilitator is the fee payer, so the buyer's signature alone cannot move funds; the seller's
// server must forward it to /settle, which Teraan only does after the evidence checks pass.
import { x402Client } from "@x402/core/client";
import type { PaymentPayload, PaymentRequired } from "@x402/core/types";
import { PrivateKey, createClientHederaSigner } from "@x402/hedera";
import { ExactHederaScheme } from "@x402/hedera/exact/client";

export function buyerX402(accountId: string, privateKeyHex: string) {
  const signer = createClientHederaSigner(accountId, PrivateKey.fromStringECDSA(privateKeyHex.replace(/^0x/, "")), { network: "hedera:testnet" });
  // HBAR is not a "default asset" in x402 spend controls, so allow it explicitly with a hard cap of
  // 2 HBAR per payment. This cap is the buyer's last line of defence against an inflated price.
  return new x402Client()
    .register("hedera:testnet", new ExactHederaScheme(signer))
    .setSpendControls({ allowedAssets: [{ network: "hedera:testnet", asset: "0.0.0", maxAmountPerPayment: "200000000" }] });
}

export async function pay(client: x402Client, required: PaymentRequired): Promise<PaymentPayload> {
  return client.createPaymentPayload(required);
}
