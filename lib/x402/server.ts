// x402 resource server for seller endpoints (exact scheme, Hedera testnet, HBAR).
// verify and settle are separate calls: Teraan verifies the payment, runs the harness, checks the
// evidence, and only then settles. A failed check means the signed transfer is never submitted.
import { HTTPFacilitatorClient, x402ResourceServer } from "@x402/core/server";
import type { PaymentPayload, PaymentRequirements } from "@x402/core/types";
import { ExactHederaScheme } from "@x402/hedera/exact/server";

export const NETWORK = "hedera:testnet" as const;
export const HBAR = "0.0.0";

let server: x402ResourceServer | null = null;
let ready: Promise<void> | null = null;

export async function x402Server(): Promise<x402ResourceServer> {
  if (!server) {
    const facilitator = new HTTPFacilitatorClient({ url: process.env.X402_FACILITATOR_URL || "https://api.testnet.blocky402.com" });
    server = new x402ResourceServer(facilitator).register(NETWORK, new ExactHederaScheme());
    ready = server.initialize();
  }
  await ready;
  return server;
}

// "0.3 HBAR" -> tinybars
export function priceToTinybars(price: string): string {
  const m = price.match(/^([\d.]+)\s*HBAR$/i);
  if (!m) throw new Error(`unsupported price ${price}`);
  return String(Math.round(Number(m[1]) * 1e8));
}

export async function requirementsFor(payTo: string, price: string): Promise<PaymentRequirements[]> {
  const s = await x402Server();
  return s.buildPaymentRequirements({
    scheme: "exact", network: NETWORK, payTo, maxTimeoutSeconds: 120,
    price: { asset: HBAR, amount: priceToTinybars(price) },
  });
}

export async function verify(payload: PaymentPayload, req: PaymentRequirements) {
  return (await x402Server()).verifyPayment(payload, req);
}

export async function settle(payload: PaymentPayload, req: PaymentRequirements) {
  return (await x402Server()).settlePayment(payload, req);
}

export const encodeHeader = (v: unknown) => Buffer.from(JSON.stringify(v)).toString("base64");
export const decodeHeader = <T>(v: string): T => JSON.parse(Buffer.from(v, "base64").toString("utf8")) as T;
