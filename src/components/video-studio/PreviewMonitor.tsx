"use client";

import {
  forwardRef,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { Monitor } from "lucide-react";
import type {
  AspectRatio,
  EditorSettings,
  ProjectAsset,
  TimelineState,
} from "@/lib/video-studio/editor-types";
import { framesToSeconds } from "@/lib/video-studio/timeline-utils";
import {
  RemotionPreview,
  type RemotionPreviewHandle,
} from "@/components/video-studio/RemotionPreview";
import { PlaybackControls } from "@/components/video-studio/PlaybackControls";

export type PreviewMonitorHandle = {
  playPause: () => void;
  step: (direction: -1 | 1) => void;
  fullscreen: () => void;
};

type PreviewMonitorProps = {
  settings: EditorSettings;
  timeline: TimelineState;
  assets: ProjectAsset[];
  onAspectRatioChange: (ratio: AspectRatio) => void;
  onSeekFrame: (frame: number) => void;
};

function formatTime(frame: number, fps: number) {
  const seconds = framesToSeconds(frame, fps);
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds - minutes * 60;
  return `${String(minutes).padStart(2, "0")}:${remainder.toFixed(2).padStart(5, "0")}`;
}

export const PreviewMonitor = forwardRef<
  PreviewMonitorHandle,
  PreviewMonitorProps
>(function PreviewMonitor(
  { settings, timeline, assets, onAspectRatioChange, onSeekFrame },
  ref,
) {
  const previewRef = useRef<RemotionPreviewHandle>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const hasClips = timeline.tracks.some((track) => track.clips.length > 0);
  const frameDuration = framesToSeconds(1, settings.fps);

  useImperativeHandle(
    ref,
    () => ({
      playPause: () => previewRef.current?.playPause(),
      step: (direction) => previewRef.current?.step(direction),
      fullscreen: () => previewRef.current?.fullscreen(),
    }),
    [],
  );

  return (
    <section className="flex min-h-0 flex-col bg-[#0B0D10]">
      <div className="flex h-12 shrink-0 items-center justify-between border-b border-white/8 px-4">
        <div className="flex items-center gap-2 text-xs text-[#A1A8B3]">
          <Monitor size={15} />
          <span>Monitor</span>
        </div>
        <select
          value={settings.aspectRatio}
          onChange={(event) =>
            onAspectRatioChange(event.target.value as AspectRatio)
          }
          className="h-8 rounded-lg border border-white/8 bg-[#15181E] px-2 text-xs text-[#D8DCE3]"
          aria-label="Proporção do vídeo"
        >
          <option value="9:16">9:16</option>
          <option value="16:9">16:9</option>
          <option value="1:1">1:1</option>
          <option value="4:5">4:5</option>
        </select>
      </div>

      <div className="grid min-h-0 flex-1 place-items-center overflow-hidden p-5">
        <div
          className="relative max-h-full max-w-full overflow-hidden rounded-lg border border-white/10 bg-black"
          style={{
            aspectRatio: `${settings.width}/${settings.height}`,
            width:
              settings.width >= settings.height
                ? "min(100%, 840px)"
                : "min(58%, 390px)",
          }}
        >
          {hasClips ? (
            <RemotionPreview
              ref={previewRef}
              timeline={timeline}
              settings={settings}
              assets={assets}
              onFrameUpdate={onSeekFrame}
              onPlayingChange={setIsPlaying}
            />
          ) : (
            <div className="grid h-full place-items-center text-center">
              <div>
                <Monitor size={28} className="mx-auto text-[#5F6875]" />
                <p className="mt-3 text-xs text-[#7D8694]">
                  Nenhum elemento na timeline.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="shrink-0 border-t border-white/8 px-4 py-3">
        <div className="mb-3 flex items-center justify-between text-[11px] text-[#7D8694]">
          <span>{formatTime(timeline.playheadFrame, settings.fps)}</span>
          <span>{formatTime(timeline.durationInFrames, settings.fps)}</span>
        </div>
        <PlaybackControls
          disabled={!hasClips}
          isPlaying={isPlaying}
          onPlayPause={() => previewRef.current?.playPause()}
          onStep={(direction) => previewRef.current?.step(direction)}
          onFullscreen={() => previewRef.current?.fullscreen()}
        />
        <p className="mt-2 text-center text-[10px] text-[#5F6875]">
          {settings.width} × {settings.height} · {settings.fps} FPS · passo{" "}
          {frameDuration.toFixed(3)} s
        </p>
      </div>
    </section>
  );
});
