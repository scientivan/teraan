import type { Caption } from "@remotion/captions";
import { Audio } from "@remotion/media";
import { AbsoluteFill, Composition, Sequence, Still, staticFile, useCurrentFrame } from "remotion";
import type { AppClip, Proof } from "./layout";
import { CaptionBar, ClipFrame, NarrationCaptions, captionAtFrame, fps, height, width } from "./layout";
import { Evaluation, Opening, Partners } from "./Slides";
import { Hook, hookSeconds, type PartnerCues } from "./Hook";
import appCut from "./app-cut.json";
import englishCaptions from "./captions-en.json";
import "@fontsource-variable/inter";
import "./style.css";

const openingEnd = 20 * fps;
const hookEnd = hookSeconds * fps;
const appEnd = 172 * fps;
const replayEnd = 210 * fps;
const end = 230 * fps;

type TimedClip = AppClip & { id: string; durationInFrames: number };
type Edit = { clips?: TimedClip[]; narration?: string; captions?: Caption[]; hookPartnerCues?: PartnerCues };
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
  proof: "Illustration",
  feature: "Reading balances across networks",
  actor: "Wallet owner",
};

function AppFootage({ clips = pictureClips, captions }: { clips?: TimedClip[]; captions?: Caption[] }) {
  const frame = useCurrentFrame();
  const caption = captions && captionAtFrame(captions, frame + openingEnd, fps);
  let offset = 0;
  return clips.map((clip) => {
    const from = offset;
    offset += clip.durationInFrames;
    return (
      <Sequence key={clip.id} from={from} durationInFrames={clip.durationInFrames} premountFor={fps}>
        <ClipFrame clip={clip} duration={clip.durationInFrames} caption={caption?.text} />
      </Sequence>
    );
  });
}

function Demo({ edit }: DemoProps) {
  const frame = useCurrentFrame();
  const captions = edit?.captions ?? englishCaptions;
  return (
    <AbsoluteFill>
      <Sequence durationInFrames={hookEnd}><Hook cues={edit?.hookPartnerCues} /></Sequence>
      <Sequence from={hookEnd} durationInFrames={openingEnd - hookEnd}><Opening compact /></Sequence>
      <Sequence from={openingEnd} durationInFrames={appEnd - openingEnd}><AppFootage clips={edit?.clips} captions={captions} /></Sequence>
      <Sequence from={appEnd} durationInFrames={replayEnd - appEnd}><Evaluation /></Sequence>
      <Sequence from={replayEnd} durationInFrames={end - replayEnd}><Partners /></Sequence>
      {edit?.narration && <Audio src={staticFile(edit.narration)} />}
      {(frame < openingEnd || frame >= appEnd) && <NarrationCaptions captions={captions} />}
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
      <Still id="AppPreview" component={() => <ClipFrame clip={portfolioPreview} still duration={1} caption="My portfolio counts USDC on Hedera and in Uniswap." />} {...dimensions} />
      <Still id="EvaluationPreview" component={() => <><Evaluation still /><CaptionBar text={"Access to answers cut hand-backs from\n20 to 6 and eliminated overselling."} /></>} {...dimensions} />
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
