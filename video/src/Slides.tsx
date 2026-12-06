import { Bot, Check, HandCoins, ShieldCheck, Stamp, Store } from "lucide-react";
import { Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import results from "../../eval/results/v3-c49dd15-test.json";
import manifest from "../../eval/test-manifest-v3.json";
import { Canvas, ProofTag, fps } from "./layout";

const roles = [
  { title: "Seller", line: "Lists a private method", icon: Store },
  { title: "Verifier", line: "Signs the listing status", icon: ShieldCheck },
  { title: "Buyer agent", line: "Buys with private inputs", icon: Bot },
  { title: "Wallet owner", line: "Approves trades", icon: HandCoins },
];

const brands = [
  { name: "Uniswap", file: "uniswap.png", description: "LP positions, range resets, and repayment swaps." },
  { name: "ENS", file: "ens.svg", description: "Seller identities, listing versions, and separate verifier permissions." },
  { name: "Hedera", file: "hedera.svg", description: "Verified fees over x402, HCS decisions, and SaucerSwap execution." },
];

const modes = ["standalone", "fixed_purchase", "teraan"] as const;
const headers = ["Standalone", "Fixed purchase", "Teraan"];
const policies = ["Public data only", "Always buy from one seller", "Buy when an answer can change the plan"];
const rows = [
  { key: "violations", title: "Exposure-limit violations", decimals: 0 },
  { key: "escalations", title: "Handed back to owner", decimals: 0 },
  { key: "oversoldUnits", title: "Oversold, units", decimals: 2 },
  { key: "totalCostUnits", title: "Total cost incl. expert fees, units", decimals: 2 },
] as const;

const format = (value: number, decimals: number) => value === 0 ? "0" : value.toFixed(decimals);

export function Opening({ still = false, compact = false }: { still?: boolean; compact?: boolean }) {
  return <OpeningFrame frame={useCurrentFrame()} still={still} compact={compact} />;
}

export function OpeningFrame({ frame, still = false, compact = false }: { frame: number; still?: boolean; compact?: boolean }) {
  const opacity = still ? 1 : interpolate(frame, [0, 9], [0, 1], { extrapolateRight: "clamp" });

  return (
    <Canvas>
      <ProofTag label="Illustration" />
      <div className={"slide opening" + (compact ? " compact-opening" : "")} style={{ opacity }}>
        <div className="wordmark">
          <span className="stamp"><Stamp size={50} strokeWidth={2} /></span>
          <h1>Teraan</h1>
        </div>
        <span className="gloss"><i>tanda tera</i>, a stamp certifying a scale</span>
        {!compact && <>
          <h2>Verified expertise for AI agents.</h2>
          <p className="intro-line">Sealed methods and encrypted inputs, with hardware-backed verification.</p>
        </>}
        <div className="roles">
          {roles.map(({ title, line, icon: Icon }) => (
            <div className="role" key={title}>
              <span className="role-icon"><Icon size={32} strokeWidth={2} /></span>
              <div><strong>{title}</strong><span>{line}</span></div>
            </div>
          ))}
        </div>
        <div className="catalog">
          <b>First catalog</b>
          {["Stress tests", "Exit plans", "LP ranges", "Debt repayment"].map((service) => (
            <span key={service}>{service}</span>
          ))}
        </div>
      </div>
    </Canvas>
  );
}

export function Evaluation({ still = false }: { still?: boolean }) {
  return <EvaluationFrame frame={useCurrentFrame()} still={still} />;
}

export function EvaluationFrame({ frame, still = false }: { frame: number; still?: boolean }) {
  const showMethod = !still && frame < 7 * fps;
  const showEpisode = !still && frame >= 30 * fps;
  return (
    <Canvas>
      <ProofTag label="Replay" />
      <div className="slide evaluation">
        <h1>{showMethod ? "How we replayed the test" : "Three ways to buy expertise"}</h1>
        <p className="intro-line">40 frozen test episodes with a 24-hour horizon</p>
        <p className="method">Same ETH price paths, portfolios, and mandates. Only the buying policy varied.</p>
        {showMethod ? (
          <div className="partner-grid">
            {headers.map((header, i) => (
              <div className="partner" key={header}><h2>{header}</h2><p>{policies[i]}</p></div>
            ))}
          </div>
        ) : (
          <table>
            <thead>
              <tr><th scope="col">Measure</th>{headers.map((header) => <th scope="col" key={header}><span>{header}</span></th>)}</tr>
            </thead>
            <tbody>
              {rows.map(({ key, title, decimals }) => (
                <tr key={key}>
                  <th scope="row">{title}</th>
                  {modes.map((mode) => <td key={mode}>{format(results.summary.test[mode][key], decimals)}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {showEpisode ? (
          <p className="replay-note"><span><b>Episode v3-136.</b> A stress test and exit plan moved a 10-unit Hedera trade to Uniswap. Cost fell from 2.96 to 1.46 units.</span></p>
        ) : (
          <p className="replay-note"><span className="round-check"><Check size={16} strokeWidth={3} /></span><span>Frozen manifest {manifest.sha256.slice(0, 12)}. Completed run {results.commit}.</span></p>
        )}
      </div>
    </Canvas>
  );
}

export function Partners() {
  return (
    <Canvas>
      <ProofTag label="Illustration" />
      <div className="slide partners">
        <h1>Where each partner fits</h1>
        <div className="partner-grid">
          {brands.map(({ name, file, description }) => (
            <div className="partner" key={name}>
              <span className="partner-icon"><Img src={staticFile("brand/" + file)} /></span>
              <h2>{name}</h2>
              <p>{description}</p>
            </div>
          ))}
        </div>
        <p className="partner-note">More venues later. Every expert answer is still paid and logged on Hedera.</p>
      </div>
    </Canvas>
  );
}
