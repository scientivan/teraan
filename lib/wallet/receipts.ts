// Checks a transaction by hash before anything is retried. A missing receipt after a send is
// "pending", never "failed": the transaction may still land, so the caller must not resend it.
import type { Hex } from "viem";
import { hederaPublic } from "../hedera/saucerswap";
import { uniPublic } from "../uniswap/unichain";

export type TxState = { hash: Hex; status: "success" | "reverted" | "pending"; from?: string; block?: bigint };

export async function checkTx(chain: "unichain" | "hedera", hash: Hex, waitSec = 45): Promise<TxState> {
  const c = chain === "unichain" ? uniPublic() : hederaPublic;
  const until = Date.now() + waitSec * 1000;
  for (;;) {
    try {
      const r = await c.getTransactionReceipt({ hash });
      return { hash, status: r.status === "success" ? "success" : "reverted", from: r.from, block: r.blockNumber };
    } catch { /* not found yet, or a lagging RPC node */ }
    if (Date.now() > until) return { hash, status: "pending" };
    await new Promise((r) => setTimeout(r, 3000));
  }
}

// viem's timeout error names the hash it was waiting for; pull it out so the step can be checked.
export const hashInError = (e: unknown) => (String(e).match(/0x[0-9a-fA-F]{64}/)?.[0] ?? null) as Hex | null;
