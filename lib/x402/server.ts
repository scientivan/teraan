// x402 resource server for seller endpoints (exact scheme, Hedera testnet, HBAR).
// verify and settle are separate calls: Teraan verifies the payment, runs the harness, checks the
// evidence, and only then settles. A failed check means the signed transfer is never submitted.
import { HTTPFacilitatorClient, x402ResourceServer, type FacilitatorClient } from "@x402/core/server";
import { x402Facilitator } from "@x402/core/facilitator";
import { ExactHederaScheme as FacilitatorScheme } from "@x402/hedera/exact/facilitator";
import {
  PrivateKey, createHederaClient, createHederaPreflightTransfer, createHederaSignAndSubmitTransaction,
  createHederaVerifyPayerSignature,
} from "@x402/hedera";
import type { PaymentPayload, PaymentRequirements } from "@x402/core/types";
import { ExactHederaScheme } from "@x402/hedera/exact/server";

export const NETWORK = "hedera:testnet" as const;
export const HBAR = "0.0.0";

let server: x402ResourceServer | null = null;
let ready: Promise<void> | null = null;

// X402_FACILITATOR=local runs the facilitator in this process with its own fee-payer account.
// Inside the Phala CVM the fee-payer key is derived from the TEE, so only attested code can
// co-sign (and therefore submit) a buyer's transfer. Otherwise Blocky402 is the facilitator.
function localFacilitator(): FacilitatorClient {
  const key = process.env.FEE_PAYER_KEY, account = process.env.FEE_PAYER_ACCOUNT;
  if (!key || !account) throw new Error("X402_FACILITATOR=local needs FEE_PAYER_KEY and FEE_PAYER_ACCOUNT");
  const feePayerKey = PrivateKey.fromStringECDSA(key.replace(/^0x/, ""));
  const f = new x402Facilitator().register(NETWORK, new FacilitatorScheme({
    getAddresses: () => [account],
    signAndSubmitTransaction: createHederaSignAndSubmitTransaction((n) => createHederaClient(n), feePayerKey),
    verifyPayerSignature: createHederaVerifyPayerSignature(),
    preflightTransfer: createHederaPreflightTransfer(),
  }));
  return { verify: (p, r) => f.verify(p, r), settle: (p, r) => f.settle(p, r), getSupported: async () => f.getSupported() as unknown as Awaited<ReturnType<FacilitatorClient["getSupported"]>> };
}

export async function x402Server(): Promise<x402ResourceServer> {
  if (!server) {
    const facilitator = process.env.X402_FACILITATOR === "local"
      ? localFacilitator()
      : new HTTPFacilitatorClient({ url: process.env.X402_FACILITATOR_URL || "https://api.testnet.blocky402.com" });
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
