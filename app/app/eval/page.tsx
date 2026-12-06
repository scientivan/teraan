import { AlertTriangle, Ban, Coins, FlaskConical, Hash, ShieldCheck, Store, TrendingDown } from "lucide-react";
import results from "@/eval/results/v3-c49dd15-test.json";
import manifest from "@/eval/test-manifest-v3.json";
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
      <PageHead icon={FlaskConical} title="Evaluation" text="Four buying policies replayed on the same 40 frozen test episodes. Real hourly ETH prices from June to November 2026, with generated positions and mandates."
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
                <Row icon={Coins} label="Total cost with gas and fees" value={`${x.totalCostUnits} units`} />
              </div>
              <CardHead icon={m.key === "teraan_ai" ? ShieldCheck : FlaskConical} title={m.title} text={m.text} right={m.key === "teraan_ai" ? <Chip tone="blue">This product</Chip> : undefined} />
            </Card>
          );
        })}
      </div>
      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <Note icon={ShieldCheck} title="Buying answers cut hand-backs from 20 to 6.">Public data alone handed 20 of 40 episodes back to you and sold 923 units more than the mandate needed, because its risk estimate is too loose to act on. With a verified stress answer the agent handed back 6 and sold only what the mandate needed.</Note>
        <Note icon={AlertTriangle} title="Teraan still costs 1.39 units more than always buying one seller." tone="amber">Its trades were cheaper (6.49 against 8.78 units), because it skipped one purchase and bought one exit plan that moved the trade to Uniswap. Its fees were higher, because in 7 episodes the mandate required the path test, which always buying one seller skips.</Note>
      </div>
      <div className="mt-4">
        <Card>
          <div className="panel m-1">
            <Row icon={Hash} label="Frozen test manifest" value={<span className="font-mono text-[12.5px]">{manifest.sha256.slice(0, 16)}…</span>} />
            <Row icon={FlaskConical} label="Run at commit" value={results.commit} />
          </div>
          <CardHead title="How the run was kept honest" text="Price paths are real ETH-USD hourly closes from Coinbase. Dev episodes use the first half of the year and test episodes the second half. This test list was committed before the gas-aware policy was tuned, and it ran once. Seller answers come from the real sealed seller code." />
        </Card>
      </div>
    </>
  );
}
