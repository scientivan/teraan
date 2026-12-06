"use client";
// Fee account in the profile menu. x402 on Hedera needs a native transfer signed by the payer,
// which MetaMask and Rabby cannot sign, so the wallet funds a fee account tied to its signature
// and the current mandate; the app pays each answer from it, only within the mandate budget.
import { HandCoins, Signature, Undo2 } from "lucide-react";
import { useFeeAccount } from "@/lib/ui/fee";
import { useMandate } from "@/lib/ui/store";
import { useWallet } from "@/lib/ui/wallet";
import { BrandMark } from "./brand";
import { short } from "./ui";

const txUrl = (tx: string) => `https://hashscan.io/testnet/transaction/${tx.startsWith("0x") ? tx : tx.replace("@", "-").replace(/\.(\d+)$/, "-$1")}`;

export function FeeAccount() {
  const w = useWallet();
  const [mandate] = useMandate();
  const owner = mandate.limits.accounts?.uniWallet ?? w.discovery?.owner?.uniWallet ?? w.accounts[0] ?? null;
  const fee = useFeeAccount(owner, mandate.id);
  const budget = mandate.serviceBudget.perSessionHbar;
  const btn = "inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-full px-3 text-[12.5px] font-semibold disabled:opacity-50";
  return (
    <div className="panel flex flex-col gap-2 p-3">
      <p className="flex items-center gap-2 text-[13px] font-bold"><BrandMark id="hedera" size={16} />Fee Account</p>
      <p className="text-[12px] leading-snug text-ink-2">Pays for expert answers in HBAR, only within your mandate budget. Unspent HBAR comes back when you ask.</p>
      <div className="flex items-center justify-between text-[12.5px]"><span className="text-ink-3">{fee.status?.accountId ?? (owner ? "Not opened yet" : "Connect a wallet")}</span><span className="font-semibold tnum">{fee.status ? `${fee.status.balanceHbar.toFixed(3)} HBAR` : ""}</span></div>
      {fee.lastTx && <a className="text-[12px] font-semibold text-blue-ink underline" target="_blank" rel="noreferrer" href={txUrl(fee.lastTx)}>Last transaction {short(fee.lastTx, 5)}</a>}
      {fee.err && <p className="text-[12px] font-semibold text-red" role="alert">{fee.err}</p>}
      {owner && (!fee.auth
        ? <button type="button" className={`${btn} bg-blue text-white`} onClick={fee.authorize} disabled={!!fee.busy}><Signature size={14} aria-hidden />{fee.busy ?? "Sign to open"}</button>
        : <div className="flex gap-1.5">
            <button type="button" className={`${btn} bg-blue text-white`} onClick={() => fee.fund(budget)} disabled={!!fee.busy || budget <= 0}><HandCoins size={14} aria-hidden />{fee.busy === "Waiting for your wallet" ? "Confirm in wallet" : `Fund ${budget} HBAR`}</button>
            <button type="button" className={`${btn} border border-line`} onClick={fee.refund} disabled={!!fee.busy || !fee.status?.balanceHbar}><Undo2 size={14} aria-hidden />{fee.busy === "Returning unspent HBAR" ? "Returning" : "Return"}</button>
          </div>)}
    </div>
  );
}
