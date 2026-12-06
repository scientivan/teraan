import type { Caption } from "@remotion/captions";
import { Audio } from "@remotion/media";
import { AbsoluteFill, Composition, Sequence, Still, staticFile } from "remotion";
import type { AppClip } from "./layout";
import { Canvas, CaptionBar, ClipFrame, NarrationCaptions, fps, height, width } from "./layout";
import { Evaluation, Opening, Partners } from "./Slides";
import { Hook, hookSeconds, type PartnerCues } from "./Hook";
import "@fontsource-variable/inter";
import "./style.css";

const openingEnd = 20 * fps;
const hookEnd = hookSeconds * fps;
const appEnd = 172 * fps;
const replayEnd = 210 * fps;
const end = 230 * fps;

type TimedClip = AppClip & { id: string; durationInFrames: number };
type Edit = { clips: TimedClip[]; narration: string; captions: Caption[]; hookPartnerCues?: PartnerCues };
type DemoProps = { edit: Edit | null };

const portfolioPreview: AppClip = {
  src: "clips/portfolio-preview.png",
  width: 1470,
  height: 808,
  startFrame: 0,
  proof: "Ilustrasi",
  detail: "Live app · Portfolio",
};

function Demo({ edit }: DemoProps) {
  if (!edit) return <Canvas><div className="slide">Add the approved footage and Dien’s narration to preview the edit.</div></Canvas>;

  let offset = openingEnd;
  return (
    <AbsoluteFill>
      <Sequence durationInFrames={hookEnd}><Hook cues={edit.hookPartnerCues} /></Sequence>
      <Sequence from={hookEnd} durationInFrames={openingEnd - hookEnd}><Opening compact /></Sequence>
      {edit.clips.map((clip, index) => {
        const from = offset;
        offset += clip.durationInFrames;
        return (
          <Sequence key={clip.id + index} from={from} durationInFrames={clip.durationInFrames} premountFor={fps}>
            <ClipFrame clip={clip} duration={clip.durationInFrames} />
          </Sequence>
        );
      })}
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
          if (props.edit && props.edit.clips.reduce((sum, clip) => sum + clip.durationInFrames, 0) !== appEnd - openingEnd) {
            throw new Error("The app clips must fill the 152-second app section.");
          }
          return { defaultCodec: "h264" };
        }}
        {...dimensions}
      />
    </>
  );
}
