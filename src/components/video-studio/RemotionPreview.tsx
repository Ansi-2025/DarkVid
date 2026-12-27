"use client";

import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
} from "react";
import dynamic from "next/dynamic";
import type {
  PlayerProps,
  PlayerRef,
} from "@remotion/player";
import type { AnyZodObject } from "remotion";
import type {
  EditorSettings,
  ProjectAsset,
  TimelineState,
} from "@/lib/video-studio/editor-types";
import {
  StudioComposition,
  type StudioCompositionProps,
} from "@/components/video-studio/StudioComposition";

type RemotionPlayerProps = PlayerProps<
  AnyZodObject,
  StudioCompositionProps
> &
  React.RefAttributes<PlayerRef>;

const RemotionPlayer = dynamic(
  () => import("@remotion/player").then((module) => module.Player),
  {
    ssr: false,
    loading: () => (
      <div className="grid h-full place-items-center text-xs text-[#7D8694]">
        Carregando preview...
      </div>
    ),
  },
) as React.ComponentType<RemotionPlayerProps>;

export type RemotionPreviewHandle = {
  playPause: () => void;
  step: (direction: -1 | 1) => void;
  fullscreen: () => void;
};

type RemotionPreviewProps = {
  timeline: TimelineState;
  settings: EditorSettings;
  assets: ProjectAsset[];
  onFrameUpdate: (frame: number) => void;
  onPlayingChange: (playing: boolean) => void;
};

export const RemotionPreview = forwardRef<
  RemotionPreviewHandle,
  RemotionPreviewProps
>(function RemotionPreview(
  { timeline, settings, assets, onFrameUpdate, onPlayingChange },
  ref,
) {
  const playerRef = useRef<PlayerRef>(null);

  useEffect(() => {
    const player = playerRef.current;
    if (!player) return;
    const handleFrame = (event: { detail: { frame: number } }) => {
      const frame = event.detail.frame;
      onFrameUpdate(frame);
    };
    const handlePlay = () => {
      onPlayingChange(true);
    };
    const handlePause = () => {
      onPlayingChange(false);
    };
    player.addEventListener("frameupdate", handleFrame);
    player.addEventListener("play", handlePlay);
    player.addEventListener("pause", handlePause);
    return () => {
      player.removeEventListener("frameupdate", handleFrame);
      player.removeEventListener("play", handlePlay);
      player.removeEventListener("pause", handlePause);
    };
  }, [onFrameUpdate, onPlayingChange]);

  useEffect(() => {
    const player = playerRef.current;
    if (player && player.getCurrentFrame() !== timeline.playheadFrame) {
      player.seekTo(timeline.playheadFrame);
    }
  }, [timeline.playheadFrame]);

  useImperativeHandle(
    ref,
    () => ({
      playPause: () => {
        const player = playerRef.current;
        if (!player) return;
        if (player.isPlaying()) player.pause();
        else player.play();
      },
      step: (direction) => {
        const player = playerRef.current;
        if (!player) return;
        player.pause();
        player.seekTo(
          Math.max(
            0,
            Math.min(
              timeline.durationInFrames - 1,
              player.getCurrentFrame() + direction,
            ),
          ),
        );
      },
      fullscreen: () => {
        const player = playerRef.current;
        if (!player) return;
        if (player.isFullscreen()) player.exitFullscreen();
        else player.requestFullscreen();
      },
    }),
    [timeline.durationInFrames],
  );

  const inputProps: StudioCompositionProps = {
    timeline,
    settings,
    assets,
  };

  return (
    <RemotionPlayer
      ref={playerRef}
      component={StudioComposition}
      inputProps={inputProps}
      durationInFrames={timeline.durationInFrames}
      compositionWidth={settings.width}
      compositionHeight={settings.height}
      fps={settings.fps}
      initialFrame={timeline.playheadFrame}
      controls={false}
      clickToPlay={false}
      spaceKeyToPlayOrPause={false}
      showVolumeControls={false}
      autoPlay={false}
      loop={false}
      moveToBeginningWhenEnded
      acknowledgeRemotionLicense
      style={{ width: "100%", height: "100%" }}
      errorFallback={({ error }) => (
        <div className="grid h-full place-items-center px-4 text-center text-xs text-red-300">
          Não foi possível carregar o preview: {error.message}
        </div>
      )}
    />
  );
});
