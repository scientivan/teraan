"use client";
// Seller self-service: write a method, test it, seal it to the CVM in the browser, sign the
// listing with your wallet, and have the verifier check it. Plaintext never leaves this page.
import { useMemo, useState } from "react";
import { type LucideIcon, GitBranch, Tag, BadgeCheck, Code2, FileLock2, FlaskConical, Loader2, PenLine, ShieldCheck, Store, Timer, Wallet } from "lucide-react";
import { encryptTo, ephemeralKeypair, sha256Hex, toHex } from "@/lib/harness/crypto";
import { TEMPLATES } from "@/lib/sellers/templates";
import { ensureChain, eth, useWallet } from "@/lib/ui/wallet";
import { Button, Card, CardHead, Chip, Explain, ExtLink, Note, PageHead, Row, short } from "@/components/ui";
import { brandIcon } from "@/components/brand";

const SERVICE_LABEL: Record<string, string> = { stress_test: "Stress test", exit_plan: "Exit plan", lp_range: "LP range", debt_repay: "Debt repayment" };
const MODELS = ["gemini-3.1-flash-lite", "gemini-3.5-flash-lite", "gemini-3.6-flash"];
const REQUEST_TYPES = {
  EIP712Domain: [{ name: "name", type: "string" }, { name: "version", type: "string" }, { name: "chainId", type: "uint256" }],
  ListingRequest: [
    { name: "name", type: "string" }, { name: "service", type: "string" }, { name: "version", type: "string" },
    { name: "methodHash", type: "string" }, { name: "model", type: "string" }, { name: "price", type: "string" },
    { name: "payTo", type: "string" }, { name: "coverage", type: "string" }, { name: "etaSec", type: "uint256" },
    { name: "summary", type: "string" }, { name: "sealedSha256", type: "string" },
  ],
};
type Step = { label: string; state: "wait" | "run" | "done" | "fail"; detail?: React.ReactNode };

function Field({ id, label, children, help, icon: Icon }: { id: string; label: string; children: React.ReactNode; help?: string; icon?: LucideIcon }) {
  return (
    <div className="flex items-center gap-3 border-b border-line-soft px-3 py-2.5 last:border-0">
      {Icon && <Icon size={18} className="shrink-0 text-ink-3" aria-hidden />}
      <label htmlFor={id} className="flex-1"><span className="block text-[13.5px] font-semibold">{label}</span>{help && <span className="block text-[12.5px] text-ink-2">{help}</span>}</label>
      {children}
    </div>
  );
}
const input = "h-[34px] w-[200px] rounded-[10px] border border-line bg-card px-2.5 text-[13.5px] font-semibold outline-none focus:border-blue";

export default function Sell() {
  const w = useWallet();
  const seller = w.accounts[0] ?? null;
  const hederaOf = w.discovery?.accounts.find((a) => a.address.toLowerCase() === seller?.toLowerCase())?.hederaAccount ?? "";
  const [service, setService] = useState("stress_test");
  const [label, setLabel] = useState("");
  const [version, setVersion] = useState("1.0.0");
  const [price, setPrice] = useState("0.2");
  const [payTo, setPayTo] = useState("");
  const [model, setModel] = useState(MODELS[1]);
  const [eta, setEta] = useState(20);
  const [summary, setSummary] = useState("Stablecoin exposure under fixed ETH shocks, from the LP range and balances.");
  const [source, setSource] = useState(TEMPLATES.stress_test.source);
  const [test, setTest] = useState<{ ok: boolean; text: string } | null>(null);
  const [steps, setSteps] = useState<Step[]>([]);
  const [busy, setBusy] = useState(false);
  const name = `${label}.teraan.eth`;
  const methodHash = useMemo(() => sha256Hex(source), [source]);

  const pickService = (s: string) => { setService(s); setSource(TEMPLATES[s].source); setTest(null); };
  // Runs the method on sample input in this browser, the same call the sandbox makes.
  const runTest = () => {
    try {
      const out = new Function(`${source}\n;return run(${JSON.stringify(TEMPLATES[service].input)});`)() as { result: unknown; explainPrompt: string };
      if (!out || typeof out.explainPrompt !== "string" || out.result === undefined) throw new Error("run(input) must return { result, explainPrompt }");
      setTest({ ok: true, text: JSON.stringify(out.result, null, 1).slice(0, 900) });
    } catch (e) { setTest({ ok: false, text: String((e as Error).message ?? e) }); }
  };

  const publish = async () => {
    const set = (i: number, s: Partial<Step>) => setSteps((x) => x.map((y, j) => (j === i ? { ...y, ...s } : y)));
    setBusy(true);
    setSteps([{ label: "Seal the method to the CVM key", state: "run" }, { label: "Sign the listing in your wallet", state: "wait" }, { label: "Write the listing to ENS", state: "wait" }, { label: "Verifier checks and signs", state: "wait" }]);
    let i = 0;
    try {
      const k = await (await fetch("/api/sell/seal-key")).json();
      if (!k.sealPubKey) throw new Error(k.error ?? "no sealing key");
      const eph = ephemeralKeypair();
      const sealed = { ephPub: toHex(eph.pub), box: encryptTo(k.sealPubKey, eph.priv, source), methodHash };
      set(0, { state: "done", detail: `sealed for CVM ${short(k.composeHash, 4)}, hash ${short(methodHash, 5)}` });
      i = 1; set(1, { state: "run" });
      const req = { name, service, version, methodHash, model, price: `${Number(price)} HBAR`, payTo: payTo || hederaOf, coverage: JSON.stringify(TEMPLATES[service].coverage), etaSec: eta, summary, sealedSha256: sha256Hex(JSON.stringify(sealed)) };
      const p = eth(); if (!p || !seller) throw new Error("connect a wallet first");
      await ensureChain(p, 11155111);
      const signature = (await p.request({ method: "eth_signTypedData_v4", params: [seller, JSON.stringify({ domain: { name: "Teraan listing request", version: "1", chainId: 11155111 }, types: REQUEST_TYPES, primaryType: "ListingRequest", message: req })] })) as string;
      set(1, { state: "done", detail: `signed by ${short(seller, 4)}` });
      i = 2; set(2, { state: "run" });
      const r = await fetch("/api/sell/publish", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ req, signature, sealed }) });
      const j = await r.json(); if (!r.ok) throw new Error(j.error);
      set(2, { state: "done", detail: <ExtLink href={`https://sepolia.etherscan.io/tx/${j.tx}`}>ENS write {short(j.tx, 4)}</ExtLink> });
      i = 3; set(3, { state: "run" });
      const v = await (await fetch("/api/sell/verify", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name }) })).json();
      if (v.error) throw new Error(v.error);
      set(3, { state: v.status === "active" ? "done" : "fail", detail: <>{v.status === "active" ? "Verified and active." : `Not verified: ${v.checks.filter((c: { ok: boolean }) => !c.ok).map((c: { id: string }) => c.id).join(", ")}.`} {v.tx && <ExtLink href={`https://sepolia.etherscan.io/tx/${v.tx}`}>proof {short(v.tx, 4)}</ExtLink>}</> });
    } catch (e) { set(i, { state: "fail", detail: String((e as Error).message ?? e).slice(0, 200) }); }
    setBusy(false);
  };

  const ready = !!seller && /^[a-z0-9][a-z0-9-]{1,30}$/.test(label) && Number(price) > 0 && Number(price) <= 2 && /^0\.0\.\d+$/.test(payTo || hederaOf) && test?.ok;

  return (
    <>
      <PageHead icon={Tag} title="Sell on Teraan" text="Package a method as a paid answer. Buyers find it on ENS, pay over x402, and get proof of what ran." />
      {!seller && <div className="mb-4"><Note icon={Wallet} title="Connect a wallet to sell" tone="amber">The listing is signed by your wallet, and that address is stored on ENS as the seller.</Note></div>}

      <div className="grid items-start gap-4 xl:grid-cols-[1fr_1fr]">
        <Card>
          <div className="panel m-1">
            <Field id="svc" icon={Store} label="Service" help="Buyers look for this kind of answer">
              <select id="svc" value={service} onChange={(e) => pickService(e.target.value)} className={input}>{Object.keys(TEMPLATES).map((s) => <option key={s} value={s}>{SERVICE_LABEL[s]}</option>)}</select>
            </Field>
            <Field id="lbl" icon={brandIcon("ens")} label="ENS name" help={label ? name : "Your listing lives at <name>.teraan.eth"}>
              <input id="lbl" value={label} onChange={(e) => setLabel(e.target.value.toLowerCase())} placeholder="mystress" className={input} />
            </Field>
            <Field id="ver" icon={GitBranch} label="Version" help="Publish a new version to change the method or price"><input id="ver" value={version} onChange={(e) => setVersion(e.target.value)} className={input} /></Field>
            <Field id="price" icon={brandIcon("hbar")} label="Price per answer" help="HBAR, at most 2"><input id="price" type="number" step="0.05" value={price} onChange={(e) => setPrice(e.target.value)} className={input} /></Field>
            <Field id="pay" icon={brandIcon("hedera")} label="Paid to" help="Your Hedera testnet account"><input id="pay" value={payTo || hederaOf} onChange={(e) => setPayTo(e.target.value)} placeholder="0.0.12345" className={input} /></Field>
            <Field id="model" icon={brandIcon("gemini")} label="Model for the explanation" help="The harness calls it and signs what answered">
              <select id="model" value={model} onChange={(e) => setModel(e.target.value)} className={input}>{MODELS.map((m) => <option key={m}>{m}</option>)}</select>
            </Field>
            <Field id="eta" icon={Timer} label="Answer time" help="Seconds, used by buyers with a deadline"><input id="eta" type="number" value={eta} onChange={(e) => setEta(Number(e.target.value))} className={input} /></Field>
            <Field id="sum" icon={PenLine} label="One line for buyers"><input id="sum" value={summary} onChange={(e) => setSummary(e.target.value)} className={input} /></Field>
          </div>
          <CardHead icon={brandIcon("ens")} title="Listing" text={<>Written to ENS under teraan.eth with your address and signature next to it. A separate verifier key then marks it active.<Explain term="Who writes what">ENS setter roles on this resolver are scoped per record key, not per name, so sellers do not get direct write access: one seller could overwrite another’s price. You sign the listing, Teraan’s operator writes exactly what you signed, and your signature is stored so anyone can check it.</Explain></>} />
        </Card>

        <Card>
          <div className="panel m-1 p-0">
            <label htmlFor="src" className="sr-only">Method source</label>
            <textarea id="src" value={source} onChange={(e) => { setSource(e.target.value); setTest(null); }} spellCheck={false}
              className="h-[330px] w-full resize-y rounded-[12px] bg-card p-3 font-mono text-[12.5px] leading-relaxed outline-none" />
          </div>
          <div className="panel m-1">
            <Row icon={FileLock2} label="Method hash, published on ENS" value={short(methodHash, 6)} />
            {test && <div className="border-t border-line-soft px-3 py-2"><p className={`text-[12.5px] font-bold ${test.ok ? "text-blue-ink" : "text-red"}`}>{test.ok ? "Sample run returned" : "Sample run failed"}</p><pre className="mt-1 max-h-40 overflow-auto text-[12px] text-ink-2">{test.text}</pre></div>}
          </div>
          <CardHead icon={Code2} title="Method" text="One function, run(input), returning { result, explainPrompt }. It runs in a sandbox with no network, clock, or randomness. Only the hash is public; the code is sealed to the CVM in this browser." />
          <div className="flex flex-wrap gap-2 px-3 pb-3">
            <Button kind="ghost" icon={FlaskConical} onClick={runTest}>Test on sample input</Button>
            <Button icon={busy ? Loader2 : PenLine} onClick={publish} disabled={!ready || busy}>{busy ? "Publishing" : "Seal, sign, and publish"}</Button>
          </div>
        </Card>
      </div>

      {steps.length > 0 && (
        <Card className="mt-4">
          <div className="panel m-1">
            {steps.map((s) => (
              <div key={s.label} className="flex flex-wrap items-center gap-3 border-b border-line-soft px-3 py-2.5 last:border-0">
                {s.state === "run" ? <Loader2 size={16} className="animate-spin text-blue" aria-hidden /> : s.state === "done" ? <BadgeCheck size={16} className="text-blue" aria-hidden /> : s.state === "fail" ? <ShieldCheck size={16} className="text-red" aria-hidden /> : <Timer size={16} className="text-ink-3" aria-hidden />}
                <span className="text-[13.5px] font-bold">{s.label}</span>
                <Chip tone={s.state === "done" ? "blue" : s.state === "fail" ? "red" : "plain"}>{s.state === "wait" ? "waiting" : s.state === "run" ? "working" : s.state === "done" ? "done" : "failed"}</Chip>
                <span className="text-[12.5px] text-ink-2">{s.detail}</span>
              </div>
            ))}
          </div>
          <CardHead icon={brandIcon("ens")} title={`Publishing ${name}`} text="When the verifier marks it active, it appears on the Market page and buyers can pay for it. Purchases run in the Phala CVM, which must know the self-service gate (redeploy noted in the README)." />
        </Card>
      )}
    </>
  );
}
