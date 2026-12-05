import { AlertTriangle, Ban, Coins, FlaskConical, Hash, ShieldCheck, Store, TrendingDown } from "lucide-react";
import results from "@/eval/results/latest.json";
import manifest from "@/eval/test-manifest.json";
import { Card, CardHead, Chip, Note, PageHead, Row } from "@/components/ui";

type M = { episodes: number; violations: number; escalations: number; oversoldUnits: number; undersoldUnits: number; answerMissedRequiredScenario: number; totalCostUnits: number; feesHbar: number; purchases: number };
const MODES = [
  { key: "standalone", title: "Public data only", text: "Never buys. Plans for the worst case it can estimate from public data." },
  { key: "fixed_purchase", title: "Always buy one seller", text: "Buys the cheapest stress test every time, whatever the mandate asks." },
  { key: "teraan", title: "Teraan", text: "Buys only when the answer could change the plan, from the cheapest verified seller that covers the mandate." },
] as const;

export default function Eval() {
  const test = (results.summary as Record<string, Record<string, M>>).test;
  return (
    <>
      <PageHead title="Evaluation" text="Three buying policies replayed on the same 40 frozen test episodes. Synthetic paths, calibrated to the testnet quotes." />
      <div className="grid gap-4 xl:grid-cols-3">
        {MODES.map((m) => {
          const x = test[m.key];
          return (
            <Card key={m.key}>
              <div className="panel m-1">
                <Row icon={AlertTriangle} label="Episodes over the cap" value={`${x.violations} of ${x.episodes}`} />
                <Row icon={Ban} label="Handed back to you" value={`${x.escalations} of ${x.episodes}`} />
                <Row icon={TrendingDown} label="Sold beyond the mandate minimum" value={`${x.oversoldUnits} units`} />
                <Row icon={Store} label="Answers missing a required test" value={`${x.answerMissedRequiredScenario}`} />
                <Row icon={Coins} label="Fees paid for answers" value={`${x.feesHbar} HBAR, ${x.purchases} buys`} />
              </div>
              <CardHead icon={m.key === "teraan" ? ShieldCheck : FlaskConical} title={m.title} text={m.text} right={m.key === "teraan" ? <Chip tone="blue">This product</Chip> : undefined} />
            </Card>
          );
        })}
      </div>
      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <Note icon={ShieldCheck} title="Buying answers cut breaches from 11 to 4.">Public data alone overestimates the risk, so it often asks for a cut larger than the sell limit and hands the decision back. With a verified stress answer the agent cut only what the mandate needed.</Note>
        <Note icon={AlertTriangle} title="Teraan matched the fixed buyer and paid more." tone="amber">Both reached the same plans. Teraan spent 4.8 HBAR more because it bought the path test when the mandate required one, which the fixed buyer skipped in 12 episodes. In this set the public estimate always left the plan open, so Teraan never skipped a purchase.</Note>
      </div>
      <div className="mt-4">
        <Card>
          <div className="panel m-1">
            <Row icon={Hash} label="Frozen test manifest" value={<span className="font-mono text-[12.5px]">{manifest.sha256.slice(0, 16)}…</span>} />
            <Row icon={FlaskConical} label="Run at commit" value={results.commit} />
          </div>
          <CardHead title="How the run was kept honest" text="Episodes were generated from fixed seeds and the test list was committed before any policy ran on it. Policy fixes were made on the 20 dev episodes only. Seller answers come from the real sealed seller code in the same sandbox." />
        </Card>
      </div>
    </>
  );
}
