import type { Caption } from "@remotion/captions";
import { Video } from "@remotion/media";
import type { ReactNode } from "react";
import { AbsoluteFill, Img, staticFile, useCurrentFrame, useVideoConfig } from "remotion";

export const width = 1920;
export const height = 1080;
export const fps = 30;

export type Proof = "Illustration" | "Replay" | "Testnet execution";
export type Crop = { left: number; top: number; right: number; bottom: number };
export type AppClip = {
  src: string;
  width: number;
  height: number;
  crop?: Crop;
  startFrame: number;
  proof: Proof;
  detail?: string;
  logo?: "phala";
  evidence?: { text: string; url?: string };
};

export function Canvas({ children }: { children: ReactNode }) {
  return <AbsoluteFill className="canvas">{children}</AbsoluteFill>;
}

export function ProofTag({ label, detail, logo }: { label: Proof; detail?: string; logo?: AppClip["logo"] }) {
  return (
    <div className="proof">
      <span>{label}</span>
      {logo && <Img src={staticFile("brand/" + logo + ".svg")} />}
      {detail && <b>{detail}</b>}
    </div>
  );
}

export function CaptionBar({ text }: { text: string }) {
  return <div className="caption-lane"><div className="caption">{text}</div></div>;
}

export function NarrationCaptions({ captions }: { captions: Caption[] }) {
  const frame = useCurrentFrame();
  const { fps: frameRate } = useVideoConfig();
  const time = frame / frameRate * 1000;
  const active = captions.find(({ startMs, endMs }) => time >= startMs && time < endMs);
  return active ? <CaptionBar text={active.text} /> : null;
}

type ClipFrameProps = { clip: AppClip; duration: number; still?: boolean };

export function ClipFrame({ clip, duration, still = false }: ClipFrameProps) {
  const crop = clip.crop ?? { left: 0, top: 0, right: 0, bottom: 0 };
  const croppedWidth = clip.width - crop.left - crop.right;
  const croppedHeight = clip.height - crop.top - crop.bottom;
  const scale = Math.min(1696 / croppedWidth, 800 / croppedHeight);
  const mediaStyle = {
    position: "absolute",
    left: -crop.left * scale,
    top: -crop.top * scale,
    width: clip.width * scale,
    height: clip.height * scale,
  } as const;

  return (
    <Canvas>
      <ProofTag label={clip.proof} detail={clip.detail} logo={clip.logo} />
      {clip.evidence && (
        <div className="clip-evidence">
          {clip.evidence.url ? <a href={clip.evidence.url} target="_blank" rel="noreferrer">{clip.evidence.text}</a> : clip.evidence.text}
        </div>
      )}
      <div className="app-box" style={{ width: croppedWidth * scale, height: croppedHeight * scale }}>
        {still ? (
          <Img src={staticFile(clip.src)} style={mediaStyle} />
        ) : (
          <Video
            src={staticFile(clip.src)}
            trimBefore={clip.startFrame}
            trimAfter={clip.startFrame + duration}
            muted
            style={mediaStyle}
          />
        )}
      </div>
    </Canvas>
  );
}
