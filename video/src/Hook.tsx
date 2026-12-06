import { ArrowRight, Bot, Check, Coins, LockKeyhole, Stamp, Store } from "lucide-react";
import { Easing, Img, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Canvas, CaptionBar, ProofTag } from "./layout";
import "./hook.css";

export const hookSeconds = 12;
export type PartnerCues = { ens: number; hedera: number; uniswap: number };

const previewCues: PartnerCues = { ens: 6.1, hedera: 7.55, uniswap: 9.8 };
const partners = [
  {
    key: "ens", name: "ENS", action: "Find", logo: "ens.svg",
    title: "Find experts by ENS name", detail: "Listing versions and verifier revocation",
  },
  {
    key: "hedera", name: "Hedera", action: "Pay", logo: "hedera.svg",
    title: "x402 settles after 9 checks pass", detail: "Decision records on HCS",
  },
  {
    key: "uniswap", name: "Uniswap", action: "Act", logo: "uniswap.png",
    title: "Approve LP changes and swaps", detail: "Range resets and swaps for repayment",
  },
] as const;

function progress(time: number, start: number, end: number) {
  return interpolate(time, [start, end], [0, 1], {
    extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.cubic),
  });
}

function Study({ time }: { time: number }) {
  const fees = 199.3;
  const loss = 260.1;
  const scale = 280;
  const count = 49.5 * progress(time, 0, 1.8);

  return (
    <div className="hook-stage study-stage">
      <div>
        <p className="study-scope">In the 2021 sample</p>
        <h1 className="study-stat">{count.toFixed(1)}<span>%</span></h1>
        <p className="study-claim">of Uniswap v3 LPs<br />underperformed holding</p>
      </div>
      <section className="fee-chart" aria-label="Aggregate fees and impermanent loss in the study sample">
        <div className="fee-row">
          <p><b>Fees</b><strong>$199.3M</strong></p>
          <div className="fee-track"><div style={{ width: fees / scale * progress(time, 0.12, 1.22) * 100 + "%" }} /></div>
        </div>
        <div className="fee-row">
          <p><b>Impermanent loss</b><strong>$260.1M</strong></p>
          <div className="fee-track is-loss"><div style={{ width: loss / scale * progress(time, 0.45, 1.85) * 100 + "%" }} /></div>
        </div>
        <p className="fee-foot" style={{ opacity: progress(time, 1.25, 1.85) }}><b>$60.8M</b> less than holding, in aggregate</p>
      </section>
      <p className="study-source">Loesch et al., <i>Impermanent Loss in Uniswap v3</i>, 2021 · 17 pools · 43% of TVL</p>
    </div>
  );
}

function HookBrand() {
  return (
    <div className="hook-brand">
      <span className="stamp"><Stamp size={37} strokeWidth={2} /></span>
      <div><h1>Teraan</h1><p>A private marketplace for DeFi expertise</p></div>
    </div>
  );
}

function PrivateExchange({ time }: { time: number }) {
  const answer = progress(time, 3.75, 4.75);
  const payment = progress(time, 4.8, 5.8);

  return (
    <div className="hook-stage exchange-stage">
      <HookBrand />
      <div className="exchange">
        <div className="exchange-side">
          <span className="exchange-icon"><Store size={43} /></span>
          <h2>Expert seller</h2>
          <span className="lock-chip"><LockKeyhole size={23} />Method stays sealed</span>
        </div>
        <div className="exchange-lanes">
          <div className="exchange-lane">
            <b>Verified answer</b>
            <div className="exchange-track">
              <ArrowRight className="exchange-arrow" size={26} />
              <span className="exchange-token answer-token" style={{ left: 6 + 84 * answer + "%" }}><Check size={28} strokeWidth={3} /></span>
            </div>
          </div>
          <div className="exchange-lane">
            <b>Paid only after proof</b>
            <div className="exchange-track">
              <ArrowRight className="exchange-arrow reverse" size={26} />
              <span className="exchange-token coin-token" style={{ left: 90 - 84 * payment + "%", opacity: time >= 4.8 ? 1 : 0 }}><Coins size={27} /></span>
            </div>
          </div>
        </div>
        <div className="exchange-side">
          <span className="exchange-icon"><Bot size={43} /></span>
          <h2>Buyer agent</h2>
          <span className="lock-chip"><LockKeyhole size={23} />Position input stays private</span>
        </div>
      </div>
    </div>
  );
}

function PartnerFlow({ time, cues }: { time: number; cues: PartnerCues }) {
  return (
    <div className="hook-stage partner-stage">
      <HookBrand />
      <div className="hook-flow">
        {partners.map(({ key, name, action, logo, title, detail }, index) => {
          const reveal = progress(time, cues[key], cues[key] + 0.25);
          return (
            <div className="hook-partner" key={key} style={{ opacity: reveal, transform: "translateX(" + (1 - reveal) * 18 + "px)" }}>
              {index > 0 && <ArrowRight className="flow-arrow" size={32} />}
              <div className="hook-partner-head">
                <span className="partner-icon"><Img src={staticFile("brand/" + logo)} /></span>
                <h2>{name}</h2>
              </div>
              <span className="hook-verb">{action}</span>
              <strong>{title}</strong>
              <p>{detail}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function Hook({ cues = previewCues, previewCaptions = false }: {
  cues?: PartnerCues;
  previewCaptions?: boolean;
}) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return <HookFrame time={frame / fps} cues={cues} previewCaptions={previewCaptions} />;
}

export function HookFrame({ time, cues = previewCues, previewCaptions = false }: {
  time: number;
  cues?: PartnerCues;
  previewCaptions?: boolean;
}) {
  const caption = time < 3.5
    ? "Half of Uniswap v3 LPs lost money versus holding."
    : time < cues.hedera - 0.25
      ? "On Teraan, agents find experts by ENS name,"
      : time < cues.uniswap - 0.3
        ? "pay on Hedera only after proof,"
        : "and act on Uniswap, without either side exposing secrets.";

  return (
    <Canvas>
      {time < 3.5 ? <Study time={time} /> : time < 6 ? <PrivateExchange time={time} /> : <PartnerFlow time={time} cues={cues} />}
      {time >= 3.5 && <ProofTag label="Ilustrasi" />}
      {previewCaptions && <CaptionBar text={caption} />}
    </Canvas>
  );
}
