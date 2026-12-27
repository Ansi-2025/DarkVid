"use client";

import { AbsoluteFill, Img, Sequence } from "remotion";
import { Audio, Video } from "@remotion/media";
import type {
  EditorSettings,
  ProjectAsset,
  TimelineClip,
  TimelineState,
} from "@/lib/video-studio/editor-types";

export type StudioCompositionProps = {
  timeline: TimelineState;
  settings: EditorSettings;
  assets: ProjectAsset[];
};

function clipStyle(clip: TimelineClip) {
  return {
    position: "absolute" as const,
    left: clip.position.x,
    top: clip.position.y,
    width: clip.position.width,
    height: clip.position.height,
    opacity: clip.opacity,
    transform: `scale(${clip.scale}) rotate(${clip.rotation}deg)`,
    transformOrigin: "center",
  };
}

function ClipContent({
  clip,
  assets,
  settings,
  trackMuted,
}: {
  clip: TimelineClip;
  assets: ProjectAsset[];
  settings: EditorSettings;
  trackMuted: boolean;
}) {
  const asset = clip.assetId
    ? assets.find((item) => item.id === clip.assetId)
    : undefined;
  const source = asset?.signedUrl;
  const trimBefore = clip.sourceStartFrame / settings.fps;

  if (clip.type === "video" && source) {
    return (
      <Video
        src={source}
        trimBefore={trimBefore}
        durationInFrames={clip.durationInFrames}
        playbackRate={clip.speed}
        volume={clip.volume}
        muted={clip.muted || trackMuted}
        style={{ width: "100%", height: "100%", objectFit: "cover" }}
      />
    );
  }

  if (clip.type === "image" && source) {
    return (
      <Img
        src={source}
        style={{ width: "100%", height: "100%", objectFit: "cover" }}
      />
    );
  }

  if (clip.type === "audio" && source) {
    return (
      <Audio
        src={source}
        trimBefore={trimBefore}
        durationInFrames={clip.durationInFrames}
        playbackRate={clip.speed}
        volume={clip.volume}
        muted={clip.muted || trackMuted}
      />
    );
  }

  if (clip.type === "text") {
    const text = clip.text;
    return (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent:
            text?.align === "left"
              ? "flex-start"
              : text?.align === "right"
                ? "flex-end"
                : "center",
          color: text?.color ?? "#ffffff",
          fontFamily: text?.fontFamily ?? "Arial",
          fontSize: text?.fontSize ?? 64,
          fontWeight: text?.fontWeight ?? "bold",
          textAlign: text?.align ?? "center",
          textShadow: text?.shadow,
          WebkitTextStroke:
            text?.strokeWidth && text.strokeColor
              ? `${text.strokeWidth}px ${text.strokeColor}`
              : undefined,
        }}
      >
        {text?.content ?? ""}
      </div>
    );
  }

  return null;
}

export function StudioComposition({
  timeline,
  settings,
  assets,
}: StudioCompositionProps) {
  return (
    <AbsoluteFill style={{ backgroundColor: "#000000" }}>
      {timeline.tracks.map((track) =>
        track.visible
          ? track.clips.map((clip) => (
              <Sequence
                key={clip.id}
                from={clip.startFrame}
                durationInFrames={clip.durationInFrames}
              >
                <div style={clipStyle(clip)}>
                  <ClipContent
                    clip={clip}
                    assets={assets}
                    settings={settings}
                    trackMuted={track.muted}
                  />
                </div>
              </Sequence>
            ))
          : null,
      )}
    </AbsoluteFill>
  );
}
