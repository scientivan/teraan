"use client";

import { LaterStrip } from "@/components/later";
import { IdeaField } from "@/components/idea-field";
import { LATER_CATEGORIES } from "@/components/listing";
import { Select } from "@/components/select";
import { Suspense, useMemo, useState, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import { BadgeCheck, ChevronDown, FileLock2, FlaskConical, Loader2, PenLine, ShieldCheck, Tag, Timer, Wallet } from "lucide-react";
import { encryptTo, ephemeralKeypair, sha256Hex, toHex } from "@/lib/harness/crypto";
import { TEMPLATES } from "@/lib/sellers/templates";
import { ensureChain, eth, useWallet } from "@/lib/ui/wallet";
import { DESCRIPTION_LIMIT, LABEL_PATTERN, REQUEST_TYPES, requestDomain, TITLE_LIMIT, type ListingRequest } from "@/lib/ens/listing-request";
import { LISTING_LABELS } from "@/lib/agent/market-labels";
import { Button, ButtonLink, Card, CardHead, Chip, Explain, ExtLink, Note, PageHead, Row, short } from "@/components/ui";
import { BrandMark, brandIcon } from "@/components/brand";
import { FlowStepHeading, FlowSteps } from "@/components/flow-steps";

const CATEGORIES: Record<string, { label: string; question: string; brand: "uniswap" | "saucerswap" | "morpho" | "hedera" }> = {
  stress_test: { brand: "hedera", label: "Stress test", question: "How much USDC is at risk if ETH drops?" },
  exit_plan: { brand: "saucerswap", label: "Exit plan", question: "Which trades can reduce a position within the buyer’s limits?" },
  lp_range: { brand: "uniswap", label: "LP range", question: "Which price range could better protect a liquidity position?" },
  debt_repay: { brand: "morpho", label: "Debt repayment", question: "How can the buyer get enough USDC to repay a loan?" },
};
const MODELS = ["gemini-3.1-flash-lite", "gemini-3.5-flash-lite", "gemini-3.6-flash"];
const STEP_TITLES = ["Name", "Description", "Category", "ENS Name", "Method", "Price and Payout", "Review and Publish"];
const PUBLISH_STAGES = ["Seal the method", "Sign in your wallet", "Write the ENS listing", "Verify the listing"];
type PublishStage = { state: "wait" | "run" | "done" | "fail"; detail?: ReactNode };

const input = "flow-input";
const STEP_TEXT = [
  "Start with the name buyers will see in Market. You can change the address later.",
  "Say in one or two sentences what your answer helps a buyer decide.",
  "The category decides which question from a buyer's agent your method answers, and where it is listed in Market.",
  "Your listing gets its own name under teraan.eth. Buyers' agents look it up there.",
  "Write the method as one JavaScript function and test it on a sample input before you publish.",
  "Set what one answer costs and where the payment goes.",
  "Check every detail, then sign the listing with your wallet.",
];

function Field({ id, label, children, help }: { id: string; label: string; children: ReactNode; help?: ReactNode }) {
  return (
    <div className="grid gap-2">
      <label htmlFor={id} className="text-[14px] font-semibold">{label}</label>
      {children}
      {help && <div className="text-[13px] text-ink-2">{help}</div>}
    </div>
  );
}

function Summary({ rows }: { rows: { icon?: ReturnType<typeof brandIcon>; label: string; value: ReactNode }[] }) {
  return <div className="panel">{rows.map((x) => <Row key={x.label} icon={x.icon} label={x.label} value={<span className="wrap-anywhere">{x.value}</span>} />)}</div>;
}

function suggestLabel(name: string) {
  return name.toLowerCase().normalize("NFKD").replace(/\p{Mark}/gu, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+/, "").slice(0, 31).replace(/-+$/, "");
}

function SellWizard({ initialName = "" }: { initialName?: string }) {
  const w = useWallet();
  const seller = w.accounts[0];
  const hederaOf = w.discovery?.accounts.find((a) => a.address.toLowerCase() === seller?.toLowerCase())?.hederaAccount ?? "";
  const [step, setStep] = useState(1);
  const [visited, setVisited] = useState(1);
  const [showError, setShowError] = useState(false);
  const [name, setName] = useState(initialName);
  const [description, setDescription] = useState("");
  const [service, setService] = useState("stress_test");
  const [customLabel, setLabel] = useState<string>();
  const label = customLabel ?? suggestLabel(name);
  const ensName = label ? `${label}.teraan.eth` : "";
  const [version, setVersion] = useState("1.0.0");
  const [price, setPrice] = useState("0.2");
  const [payoutOverride, setPayTo] = useState<string>();
  const payTo = (payoutOverride ?? hederaOf).trim();
  const [model, setModel] = useState(MODELS[1]);
  const [eta, setEta] = useState("20");
  const [source, setSource] = useState(TEMPLATES.stress_test.source);
  const [test, setTest] = useState<{ ok: boolean; text: string }>();
  const [stages, setStages] = useState<PublishStage[]>([]);
  const [busy, setBusy] = useState(false);
  const [written, setWritten] = useState(false);
  const [active, setActive] = useState(false);
  const methodHash = useMemo(() => sha256Hex(source), [source]);

  const errors = [
    !name.trim() ? "Enter a name for your method." : undefined,
    !description.trim() ? "Describe what buyers get from your method." : undefined,
    !Object.hasOwn(TEMPLATES, service) ? "Choose a category." : undefined,
    !LABEL_PATTERN.test(label) ? "Use 2 to 31 lowercase letters, numbers or hyphens. Start with a letter or number."
      : LISTING_LABELS.includes(label) ? "That name already belongs to a Teraan listing." : undefined,
    !test?.ok ? "Run a successful sample test before continuing." : undefined,
    !/^(?:\d+(?:\.\d{1,8})?|\.\d{1,8})$/.test(price) || Number(price) <= 0 || Number(price) > 2
      ? "Enter a price above zero and up to 2 HBAR, using at most eight decimal places."
      : !/^0\.0\.\d+$/.test(payTo) ? "Enter a Hedera testnet account such as 0.0.12345."
      : !Number.isInteger(Number(eta)) || Number(eta) < 5 || Number(eta) > 120 ? "Enter an answer time from 5 to 120 seconds." : undefined,
    !/^\d+\.\d+\.\d+$/.test(version) ? "Enter a version such as 1.0.0." : !seller ? "Connect your wallet to sign the listing." : undefined,
  ];
  const stepError = errors[step - 1];
  const firstIncomplete = errors.findIndex(Boolean);

  function go(next: number) {
    setStep(next);
    setVisited((previous) => Math.max(previous, next));
    setShowError(false);
  }

  function pickService(next: string) {
    if (next === service) return;
    setService(next);
    setSource(TEMPLATES[next].source);
    setTest(undefined);
  }

  function runTest() {
    try {
      const output = new Function(source + "\n;return run(" + JSON.stringify(TEMPLATES[service].input) + ");")() as { result: unknown; explainPrompt: string };
      if (!output || typeof output.explainPrompt !== "string" || output.result === undefined) throw new Error("run(input) must return result and explainPrompt.");
      setTest({ ok: true, text: JSON.stringify(output.result, null, 1).slice(0, 900) });
      setShowError(false);
    } catch (error) {
      setTest({ ok: false, text: error instanceof Error ? error.message : String(error) });
    }
  }

  function setStage(index: number, stage: PublishStage) {
    setStages((previous) => previous.map((current, i) => i === index ? stage : current));
  }

  async function verify() {
    setStage(3, { state: "run" });
    try {
      const response = await fetch("/api/sell/verify", {
        method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name: ensName }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      const verified = result.status === "active";
      setActive(verified);
      const failed = result.checks.filter((check: { ok: boolean }) => !check.ok).map((check: { id: string }) => check.id).join(", ");
      setStage(3, { state: verified ? "done" : "fail", detail: <>
        {verified ? "Verified and active." : `Checks failed for ${failed}.`}{" "}
        {result.tx && <ExtLink href={`https://sepolia.etherscan.io/tx/${result.tx}`}>See proof</ExtLink>}
      </> });
    } catch (error) {
      setStage(3, { state: "fail", detail: error instanceof Error ? error.message : String(error) });
    }
  }

  async function publish() {
    if (busy || active) return;
    if (written) {
      setBusy(true);
      try { await verify(); } finally { setBusy(false); }
      return;
    }

    setBusy(true);
    setStages(PUBLISH_STAGES.map((_, i) => ({ state: i === 0 ? "run" : "wait" })));
    let index = 0;
    try {
      const key = await (await fetch("/api/sell/seal-key")).json();
      if (!key.sealPubKey) throw new Error(key.error ?? "The sealing key is unavailable.");
      const eph = ephemeralKeypair();
      const sealed = { ephPub: toHex(eph.pub), box: encryptTo(key.sealPubKey, eph.priv, source), methodHash };
      setStage(0, { state: "done", detail: `Method hash ${short(methodHash, 5)}` });
      index = 1;
      setStage(index, { state: "run" });
      const req: ListingRequest = {
        ensName, name: name.trim(), description: description.trim(), service, version, methodHash, model, price: `${price} HBAR`,
        payTo, coverage: JSON.stringify(TEMPLATES[service].coverage), etaSec: Number(eta), sealedSha256: sha256Hex(JSON.stringify(sealed)),
      };
      const provider = eth();
      if (!provider || !seller) throw new Error("Connect a wallet first.");
      await ensureChain(provider, requestDomain.chainId);
      const typedData = {
        domain: requestDomain,
        types: {
          ...REQUEST_TYPES,
          EIP712Domain: [{ name: "name", type: "string" }, { name: "version", type: "string" }, { name: "chainId", type: "uint256" }],
        },
        primaryType: "ListingRequest",
        message: req,
      };
      const signature = await provider.request({ method: "eth_signTypedData_v4", params: [seller, JSON.stringify(typedData)] });
      setStage(1, { state: "done", detail: `Signed by ${short(seller, 4)}` });
      index = 2;
      setStage(index, { state: "run" });
      const response = await fetch("/api/sell/publish", {
        method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ req, signature, sealed }),
      });
      const listing = await response.json();
      if (!response.ok) throw new Error(listing.error);
      setWritten(true);
      setStage(2, { state: "done", detail: <ExtLink href={`https://sepolia.etherscan.io/tx/${listing.tx}`}>See ENS write</ExtLink> });
      await verify();
    } catch (error) {
      setStage(index, { state: "fail", detail: (error instanceof Error ? error.message : String(error)).slice(0, 200) });
    } finally {
      setBusy(false);
    }
  }

  function submit() {
    if (step === 7 && written) {
      void publish();
    } else if (stepError) {
      setShowError(true);
    } else if (step < 7) {
      go(step + 1);
    } else if (firstIncomplete === -1) {
      void publish();
    } else {
      go(firstIncomplete + 1);
      setShowError(true);
    }
  }

  const values: ReactNode[] = [
    name.trim(), description.trim(), CATEGORIES[service].label, ensName, test?.ok ? "Sample test passed" : undefined,
    price && payTo ? `${price} HBAR to ${payTo}` : undefined, written ? (active ? "Active on ENS" : "Written, verifying") : undefined,
  ];
  return (
    <div className="flex flex-col gap-3">
      <PageHead icon={Tag} title="Sell a Method on Teraan" text="Package your expertise as an answer that agents can find on ENS and pay for over x402." />
      <div className="flow-layout">
        <FlowSteps label="Listing steps" current={step} onSelect={go}
          steps={STEP_TITLES.map((title, i) => ({
            title,
            value: values[i],
            done: i === 6 ? active : visited > i + 1 && !errors[i],
            locked: i + 1 === step ? undefined : busy || written ? "Publishing has started"
              : i + 1 > visited || (firstIncomplete >= 0 && i > firstIncomplete) ? "Finish the steps above first" : undefined,
          }))}
          footer={<p className="text-[12.5px] leading-snug text-ink-2">Buyers pay in HBAR on Hedera testnet. The verifier checks your listing before it shows in Market.</p>} />
        <div className="flow-main">
          <section className="glass-tile flow-step-card" key={step}>
            <FlowStepHeading step={step} total={7} title={STEP_TITLES[step - 1]} text={STEP_TEXT[step - 1]} />
            <div className="mt-5">
            <form noValidate className="flex flex-col gap-5" onSubmit={(event) => { event.preventDefault(); submit(); }}>
              {step === 1 && <Field id="method-name" label="Method name">
                <input id="method-name" className={input} maxLength={TITLE_LIMIT} value={name} placeholder="ETH crash stress test" onChange={(e) => setName(e.target.value)} />
              </Field>}
              {step === 2 && <Field id="description" label="Description for buyers" help={`${description.length} of ${DESCRIPTION_LIMIT} characters`}>
                <textarea id="description" rows={3} className={input + " py-2"} maxLength={DESCRIPTION_LIMIT} value={description} onChange={(e) => setDescription(e.target.value)} />
              </Field>}
              {step === 3 && <div role="radiogroup" aria-label="Category" className="grid gap-2 md:grid-cols-2">
                {Object.entries(CATEGORIES).map(([id, c]) => (
                  <button key={id} type="button" role="radio" aria-checked={service === id} onClick={() => pickService(id)} className="choice-card">
                    <BrandMark id={c.brand} size={26} />
                    <span className="min-w-0"><span className="block text-[15px] font-semibold">{c.label}</span><span className="mt-1 block text-[13px] text-ink-2">Answers {c.question.charAt(0).toLowerCase() + c.question.slice(1)}</span></span>
                  </button>
                ))}
                {LATER_CATEGORIES.map(({ label, question }) => (
                  <div key={label} className="choice-card choice-later" aria-disabled="true">
                    <span className="min-w-0"><span className="flex items-center gap-2 text-[15px] font-semibold">{label}<span className="rounded-full bg-white/10 px-2 py-0.5 text-[11.5px] font-semibold">Coming later</span></span><span className="mt-1 block text-[13px] text-ink-2">Answers {question}</span></span>
                  </div>
                ))}
                <div className="md:col-span-2">
                  <IdeaField kind="category" placeholder="For example, how likely a stablecoin is to lose its peg this week"
                    labels={Object.fromEntries(Object.entries(CATEGORIES).map(([id, c]) => [id, c.label]))}
                    onUse={(id) => pickService(id)} />
                </div>
                <p className="panel px-3 py-2.5 text-[13px] text-ink-2 md:col-span-2">Picking a category loads starter code for the method. You edit it in step 5.</p>
              </div>}
              {step === 4 && <Field id="ens-label" label="ENS label" help="Your listing uses a name under teraan.eth. The suggestion comes from your method name.">
                <input id="ens-label" className={input} maxLength={31} value={label} onChange={(e) => setLabel(e.target.value.toLowerCase())} />
                <div className="flex items-center gap-2 rounded-xl bg-white/10 p-3 text-sm wrap-anywhere"><BrandMark id="ens" size={18} />{ensName || "Enter a label to preview the ENS name."}</div>
              </Field>}
              {step === 5 && <>
                <Field id="method-source" label="Method source" help="Write one JavaScript function, run(input), that returns result and explainPrompt.">
                  <textarea id="method-source" className={input + " min-h-64 resize-y py-2.5 font-mono text-[13px]"} spellCheck={false}
                    value={source} onChange={(e) => { setSource(e.target.value); setTest(undefined); }} />
                </Field>
                <LaterStrip title="More ways to write a method" items={["Templates with your own numbers", "Prompt methods", "Python", "WASM"]}
                  note="JavaScript is the only method type today. Every type will run sealed in the same isolated environment, with its hash on ENS." />
                <div><Button kind="ghost" icon={FlaskConical} onClick={runTest}>Test on sample input</Button></div>
                {test && <div className="rounded-xl border border-line p-3" role="status">
                  <h3 className={`text-sm font-semibold ${test.ok ? "text-green-ink" : "text-red"}`}>{test.ok ? "Sample Test Passed" : "Sample Test Failed"}</h3>
                  <pre className="mt-1 max-h-40 overflow-auto text-xs text-ink-2">{test.text}</pre>
                </div>}
                <details className="role-disclosure">
                  <summary><span>Advanced Settings</span><ChevronDown size={16} aria-hidden /></summary>
                  <div className="glass-pop mt-2 rounded-xl p-3 text-[13px] text-ink-2">
                    <p>The method runs in an isolated environment without network access, a clock, or randomness. The code is sealed in your browser. ENS stores the method hash.</p>
                    <Row icon={FileLock2} label="Method hash" value={short(methodHash, 6)} />
                  </div>
                </details>
              </>}
              {step === 6 && <div className="grid gap-4 md:grid-cols-2">
                <Field id="price" label="Price per answer" help={<span className="inline-flex items-center gap-1.5"><BrandMark id="hbar" size={15} />Up to 2 HBAR</span>}>
                  <input id="price" className={input} inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value.trim())} />
                </Field>
                <Field id="payout" label="Payout account" help={<span className="inline-flex items-center gap-1.5"><BrandMark id="hedera" size={15} />Enter a Hedera testnet account.</span>}>
                  <input id="payout" className={input} value={payoutOverride ?? hederaOf} placeholder="0.0.12345" onChange={(e) => setPayTo(e.target.value)} />
                </Field>
                <LaterStrip className="md:col-span-2" title="More ways to get paid" items={["USDC on Hedera", "Monthly subscriptions", "Volume discounts"]}
                  note="Payments stay on Hedera over x402. Only the token and the pricing change." />
                <Field id="model" label="Model for the explanation" help={<span className="inline-flex items-center gap-1.5"><BrandMark id="gemini" size={15} />Gemini explains your structured result.</span>}>
                  <Select id="model" label="Model for the explanation" className="w-full" value={model} onChange={setModel} options={MODELS.map((m) => ({ value: m, label: m }))} />
                </Field>
                <Field id="eta" label="Answer time in seconds" help="Give buyers an estimate between 5 and 120 seconds.">
                  <input id="eta" className={input} type="number" min={5} max={120} value={eta} onChange={(e) => setEta(e.target.value)} />
                </Field>
              </div>}
              {step === 7 && <>
                <Summary rows={[
                  { label: "Name", value: name.trim() || "Missing" },
                  { label: "Description", value: description.trim() || "Missing" },
                  { label: "Category", value: CATEGORIES[service].label },
                  { icon: brandIcon("ens"), label: "ENS name", value: ensName || "Missing" },
                  { label: "Method", value: test?.ok ? `Sample test passed, hash ${short(methodHash, 5)}` : "Not tested yet" },
                  { icon: brandIcon("hbar"), label: "Price per answer", value: `${price} HBAR` },
                  { icon: brandIcon("hedera"), label: "Payout account", value: payTo || "Missing" },
                  { icon: brandIcon("gemini"), label: "Model", value: model },
                  { label: "Answer time", value: `${eta} seconds` },
                ]} />
                <Field id="version" label="Version" help="Increase the version when you change what buyers receive.">
                  <input id="version" className={input} value={version} disabled={busy || written} onChange={(e) => setVersion(e.target.value)} />
                </Field>
                <Note icon={brandIcon("ens")} title="Sign Your ENS Listing">
                  Your wallet signs the listing. Teraan writes the signed details to ENS, and the verifier checks the listing before it can become active.
                  <Explain term="x402">Agents use x402 to pay for individual answers after proof checks pass.</Explain>
                </Note>
                {!seller && !written && <div className="flex flex-wrap items-center gap-2">
                  <Button kind="ghost" icon={Wallet} onClick={w.connect}>Connect wallet</Button>
                  {w.err && <span className="text-xs text-red" role="alert">{w.err}</span>}
                </div>}
              </>}
              {showError && stepError && <p className="text-[13px] font-semibold text-red" role="alert">{stepError}</p>}
              <div className="flow-actions">
                {step > 1 && <Button kind="ghost" onClick={() => go(step - 1)} disabled={busy || written}>Back</Button>}
                {active ? <ButtonLink href="/app/sell/listings">View your methods</ButtonLink> :
                  <Button type="submit" icon={step === 7 ? busy ? Loader2 : PenLine : undefined} disabled={busy}>
                    {step < 7 ? "Next" : busy ? "Publishing" : written ? "Retry verification" : "Publish"}
                  </Button>}
              </div>
            </form>
            </div>
          </section>
      {!!stages.length && <Card>
        <CardHead icon={brandIcon("ens")} title="Publish Status" />
        <div className="panel m-1" aria-live="polite">
          {stages.map(({ state, detail }, i) => (
            <div key={PUBLISH_STAGES[i]} className="flex flex-wrap items-center gap-3 border-b border-line-soft px-3 py-2.5 last:border-0">
              {state === "run" ? <Loader2 size={16} className="animate-spin text-blue" aria-hidden /> : state === "done" ? <BadgeCheck size={16} className="text-blue" aria-hidden /> : state === "fail" ? <ShieldCheck size={16} className="text-red" aria-hidden /> : <Timer size={16} className="text-ink-3" aria-hidden />}
              <span className="text-[13.5px] font-semibold">{PUBLISH_STAGES[i]}</span>
              <Chip tone={state === "done" ? "green" : state === "fail" ? "red" : "plain"}>{state === "wait" ? "Waiting" : state === "run" ? "Working" : state === "done" ? "Done" : "Failed"}</Chip>
              <span className="text-xs text-ink-2">{detail}</span>
            </div>
          ))}
        </div>
      </Card>}
        </div>
      </div>
    </div>
  );
}

function SellFromUrl() {
  const name = useSearchParams().get("name")?.slice(0, 80) || undefined;
  return <SellWizard key={name ?? "new"} initialName={name} />;
}

export default function Sell() {
  return <Suspense fallback={null}><SellFromUrl /></Suspense>;
}
