// The server signs each decision it produces, so /api/agent/execute only runs plans this server
// computed (the browser holds the decision between the two calls).
import { createHmac, timingSafeEqual } from "node:crypto";
import { deriveKey } from "../harness/crypto";
import type { Decision } from "./types";

const mac = (d: Decision) => createHmac("sha256", Buffer.from(deriveKey("teraan/decision-mac"))).update(JSON.stringify(d)).digest("hex");
export const signDecision = (d: Decision) => ({ decision: d, mac: mac(d) });
export function checkDecision(d: Decision, m: string) {
  const a = Buffer.from(mac(d), "hex"), b = Buffer.from(m || "", "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}

// Same HMAC for other server-made plans (LP range, repayment).
const macAny = (x: unknown) => createHmac("sha256", Buffer.from(deriveKey("teraan/decision-mac"))).update(JSON.stringify(x)).digest("hex");
export const signPlan = <T,>(plan: T) => ({ plan, mac: macAny(plan) });
export function checkPlan(plan: unknown, m: string) {
  const a = Buffer.from(macAny(plan), "hex"), b = Buffer.from(m || "", "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}
