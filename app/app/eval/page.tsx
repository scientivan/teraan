import { AlertTriangle, Ban, Coins, FlaskConical, Hash, ShieldCheck, Store, TrendingDown } from "lucide-react";
import results from "@/eval/results/v2-5b17ee2-test.json";
import manifest from "@/eval/test-manifest-v2.json";
import { Card, CardHead, Chip, Note, PageHead, Row } from "@/components/ui";

type M = { episodes: number; violations: number; escalations: number; oversoldUnits: number; undersoldUnits: number; answerMissedRequiredScenario: number; totalCostUnits: number; feesHbar: number; purchases: number };
const MODES = [
  { key: "standalone", title: "Public data only", text: "Never buys. Plans for the worst case it can estimate from public data." },
  { key: "fixed_purchase", title: "Always buy one seller", text: "Buys the cheapest stress test every time, whatever the mandate asks." },
  { key: "teraan", title: "Teraan rules only", text: "Buys when its formula says the answer could change the plan, from the cheapest verified seller that covers the mandate." },
  { key: "teraan_ai", title: "Teraan with Gemini", text: "Gemini decides whether to buy, from whom, and which plan to take. Wallet code checks every proposal against the mandate." },
] as const;

export default function Eval() {
  const test = (results.summary as Record<string, Record<string, M>>).test;
  return (
    <>
      <PageHead title="Evaluation" text="Four buying policies replayed on the same 40 frozen test episodes. Real hourly ETH prices from June to November 2026, with generated positions and mandates."
        right={<Chip tone="plain">Replay, not live trades</Chip>} />
      <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-4">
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
              <CardHead icon={m.key === "teraan_ai" ? ShieldCheck : FlaskConical} title={m.title} text={m.text} right={m.key === "teraan_ai" ? <Chip tone="blue">This product</Chip> : undefined} />
            </Card>
          );
        })}
      </div>
      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <Note icon={ShieldCheck} title="Buying answers halved breaches and cut needless hand-backs.">Public data alone breached the cap in 4 of 40 episodes and handed 18 back to you, because its risk estimate is too loose to act on. With a verified stress answer the agent breached in 2 and handed back 5, selling only what the mandate needed.</Note>
        <Note icon={AlertTriangle} title="Gemini skipped one purchase that changed nothing." tone="amber">In 31 of 33 exit plan questions Gemini declined to buy because both outcomes led to the same plan. That saved 0.5 HBAR once. Overall it still paid 4.3 HBAR more than always buying one seller, because the mandate sometimes required the dearer path test.</Note>
      </div>
      <div className="mt-4">
        <Card>
          <div className="panel m-1">
            <Row icon={Hash} label="Frozen test manifest" value={<span className="font-mono text-[12.5px]">{manifest.sha256.slice(0, 16)}…</span>} />
            <Row icon={FlaskConical} label="Run at commit" value={results.commit} />
          </div>
          <CardHead title="How the run was kept honest" text="Price paths are real ETH-USD hourly closes from Coinbase. Dev episodes use the first half of the year and test episodes the second half. The test list was committed before any policy ran on it, and seller answers come from the real sealed seller code." />
        </Card>
      </div>
    </>
  );
}
