import type { Caption } from "@remotion/captions";
import { Video } from "@remotion/media";
import type { ReactNode } from "react";
import { AbsoluteFill, Img, staticFile, useCurrentFrame, useVideoConfig } from "remotion";

export const width = 1920;
export const height = 1080;
export const fps = 30;

export type Proof = "Illustration" | "Replay" | "Testnet execution";
export type AppRole = "Wallet owner" | "Buyer agent" | "Expert seller" | "Verifier";
export type Crop = { left: number; top: number; right: number; bottom: number };
export type AppClip = {
  src: string;
  width: number;
  height: number;
  crop?: Crop;
  startFrame: number;
  feature: string;
  actor: AppRole;
};

export function Canvas({ children }: { children: ReactNode }) {
  return <AbsoluteFill className="canvas">{children}</AbsoluteFill>;
}

export function ProofTag({ label }: { label: Proof }) {
  return <div className="proof"><span>{label}</span></div>;
}

export function CaptionBar({ text }: { text: string }) {
  return <div className="caption-lane"><div className="caption">{text}</div></div>;
}

export function NarrationCaptions({ captions }: { captions: Caption[] }) {
  const frame = useCurrentFrame();
  const { fps: frameRate } = useVideoConfig();
  const active = captionAtFrame(captions, frame, frameRate);
  return active ? <CaptionBar text={active.text} /> : null;
}

export function captionAtFrame(captions: Caption[], frame: number, frameRate: number) {
  const frameMs = frame * 1000;
  return captions.find(({ startMs, endMs }) => frameMs >= startMs * frameRate && frameMs < endMs * frameRate);
}

type ClipFrameProps = { clip: AppClip; duration: number; still?: boolean; caption?: string };

export function ClipFrame({ clip, duration, still = false, caption }: ClipFrameProps) {
  const crop = clip.crop ?? { left: 0, top: 0, right: 0, bottom: 0 };
  const croppedWidth = clip.width - crop.left - crop.right;
  const croppedHeight = clip.height - crop.top - crop.bottom;
  const scale = Math.min(1696 / croppedWidth, 780 / croppedHeight);
  const frameWidth = Math.round(croppedWidth * scale / 4) * 4;
  const frameHeight = Math.round(croppedHeight * scale / 2) * 2;
  const scaleX = frameWidth / croppedWidth;
  const scaleY = frameHeight / croppedHeight;
  const mediaStyle = {
    position: "absolute",
    left: -crop.left * scaleX,
    top: -crop.top * scaleY,
    width: clip.width * scaleX,
    height: clip.height * scaleY,
  } as const;

  return (
    <Canvas>
      <div className="app-layout" style={{ width: frameWidth }}>
        <header className="app-header">
          <h1>{clip.feature}</h1>
          <span className="app-role">{clip.actor}</span>
        </header>
        <div className="app-box" style={{ height: frameHeight }}>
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
        {caption && <CaptionBar text={caption} />}
      </div>
    </Canvas>
  );
}
