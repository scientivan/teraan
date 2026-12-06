// Turns an optional signed fee authorisation into the payer the planners use.
import { checkAuth, feePayer, type FeeAuth } from "./fee";

export async function payerFrom(feeAuth: FeeAuth | undefined) {
  const a = await checkAuth(feeAuth);
  if (!a) return undefined;
  const fp = await feePayer(a);
  return { accountId: fp.accountId, key: fp.key, label: `your fee account, funded from ${a.owner.slice(0, 6)}…${a.owner.slice(-4)} (${fp.balanceHbar.toFixed(2)} HBAR)` };
}
