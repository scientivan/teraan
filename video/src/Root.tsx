import type { Caption } from "@remotion/captions";
import { Audio } from "@remotion/media";
import { AbsoluteFill, Composition, Sequence, Still, staticFile } from "remotion";
import type { AppClip, Proof } from "./layout";
import { Canvas, CaptionBar, ClipFrame, NarrationCaptions, fps, height, width } from "./layout";
import { Evaluation, Opening, Partners } from "./Slides";
import { Hook, hookSeconds, type PartnerCues } from "./Hook";
import appCut from "./app-cut.json";
import "@fontsource-variable/inter";
import "./style.css";

const openingEnd = 20 * fps;
const hookEnd = hookSeconds * fps;
const appEnd = 172 * fps;
const replayEnd = 210 * fps;
const end = 230 * fps;

type TimedClip = AppClip & { id: string; durationInFrames: number };
type Edit = { clips?: TimedClip[]; narration: string; captions: Caption[]; hookPartnerCues?: PartnerCues };
type DemoProps = { edit: Edit | null };

const pictureClips: TimedClip[] = appCut.map((clip) => ({
  ...clip,
  proof: clip.proof as Proof,
  logo: clip.logo === "phala" ? "phala" : undefined,
}));

const portfolioPreview: AppClip = {
  src: "clips/portfolio-preview.png",
  width: 1470,
  height: 808,
  startFrame: 0,
  proof: "Ilustrasi",
  detail: "Live app · Portfolio",
};

function AppFootage({ clips = pictureClips }: { clips?: TimedClip[] }) {
  let offset = 0;
  return clips.map((clip) => {
    const from = offset;
    offset += clip.durationInFrames;
    return (
      <Sequence key={clip.id} from={from} durationInFrames={clip.durationInFrames} premountFor={fps}>
        <ClipFrame clip={clip} duration={clip.durationInFrames} />
      </Sequence>
    );
  });
}

function Demo({ edit }: DemoProps) {
  if (!edit) return <Canvas><div className="slide">Add Dien’s narration and timed captions to preview the full edit.</div></Canvas>;

  return (
    <AbsoluteFill>
      <Sequence durationInFrames={hookEnd}><Hook cues={edit.hookPartnerCues} /></Sequence>
      <Sequence from={hookEnd} durationInFrames={openingEnd - hookEnd}><Opening compact /></Sequence>
      <Sequence from={openingEnd} durationInFrames={appEnd - openingEnd}><AppFootage clips={edit.clips} /></Sequence>
      <Sequence from={appEnd} durationInFrames={replayEnd - appEnd}><Evaluation /></Sequence>
      <Sequence from={replayEnd} durationInFrames={end - replayEnd}><Partners /></Sequence>
      <Audio src={staticFile(edit.narration)} />
      <NarrationCaptions captions={edit.captions} />
    </AbsoluteFill>
  );
}

export function Root() {
  const dimensions = { width, height };

  return (
    <>
      <Composition id="Hook" component={Hook} durationInFrames={hookEnd} fps={fps} defaultProps={{ previewCaptions: true }} {...dimensions} />
      <Composition id="AppPictureEdit" component={AppFootage} durationInFrames={appEnd - openingEnd} fps={fps} {...dimensions} />
      <Still id="OpeningPreview" component={() => <><Opening still /><CaptionBar text="Teraan comes from tanda tera, a stamp certifying a scale." /></>} {...dimensions} />
      <Still id="AppPreview" component={() => <><ClipFrame clip={portfolioPreview} still duration={1} /><CaptionBar text="My portfolio counts USDC on Hedera and in Uniswap." /></>} {...dimensions} />
      <Still id="EvaluationPreview" component={() => <><Evaluation still /><CaptionBar text="Access to answers cut hand-backs from twenty to six and eliminated overselling." /></>} {...dimensions} />
      <Composition
        id="TeraanDemo"
        component={Demo}
        fps={fps}
        durationInFrames={end}
        defaultProps={{ edit: null } satisfies DemoProps}
        calculateMetadata={({ props }) => {
          const clips = props.edit?.clips ?? pictureClips;
          if (clips.reduce((sum, clip) => sum + clip.durationInFrames, 0) !== appEnd - openingEnd) {
            throw new Error("The app clips must fill the 152-second app section.");
          }
          return { defaultCodec: "h264" };
        }}
        {...dimensions}
      />
    </>
  );
}
