"use client";

import {
  Copy,
  Scissors,
  Trash2,
  ZoomIn,
} from "lucide-react";
import type { TimelineState } from "@/lib/video-studio/editor-types";
import { TimelineRuler } from "@/components/video-studio/TimelineRuler";
import { TimelineTrack } from "@/components/video-studio/TimelineTrack";

type TimelineProps = {
  timeline: TimelineState;
  fps: number;
  selectedClipId: string | null;
  snapEnabled: boolean;
  onSeekFrame: (frame: number) => void;
  onZoomChange: (zoom: number) => void;
  onSnapChange: (enabled: boolean) => void;
  onSelectClip: (clipId: string) => void;
  onDropAsset: (assetId: string, trackId: string, startFrame: number) => void;
  onMoveStart: () => void;
  onMovePreview: (clipId: string, targetTrackId: string, startFrame: number) => void;
  onMoveCommit: () => void;
  onResizeStart: () => void;
  onResizePreview: (
    clipId: string,
    startFrame: number,
    durationInFrames: number,
    sourceStartFrame: number,
  ) => void;
  onResizeCommit: () => void;
  onSplit: () => void;
  onDelete: () => void;
  onDuplicate: () => void;
};

export function Timeline({
  timeline,
  fps,
  selectedClipId,
  snapEnabled,
  onSeekFrame,
  onZoomChange,
  onSnapChange,
  onSelectClip,
  onDropAsset,
  onMoveStart,
  onMovePreview,
  onMoveCommit,
  onResizeStart,
  onResizePreview,
  onResizeCommit,
  onSplit,
  onDelete,
  onDuplicate,
}: TimelineProps) {
  const contentWidth = timeline.durationInFrames * timeline.zoom;

  return (
    <section className="h-[280px] shrink-0 border-t border-white/8 bg-[#15181E]">
      <div className="flex h-11 items-center justify-between border-b border-white/8 px-4">
        <div>
          <h2 className="text-xs font-semibold">Timeline</h2>
          <p className="text-[10px] text-[#6F7783]">
            Arraste mídias para uma faixa compatível
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onSplit}
            disabled={!selectedClipId}
            className="grid h-8 w-8 place-items-center rounded-lg border border-white/8 text-[#A1A8B3] disabled:cursor-not-allowed disabled:opacity-40"
            title="Dividir no playhead"
            aria-label="Dividir clipe"
          >
            <Scissors size={14} />
          </button>
          <button
            type="button"
            onClick={onDuplicate}
            disabled={!selectedClipId}
            className="grid h-8 w-8 place-items-center rounded-lg border border-white/8 text-[#A1A8B3] disabled:cursor-not-allowed disabled:opacity-40"
            title="Duplicar clipe"
            aria-label="Duplicar clipe"
          >
            <Copy size={14} />
          </button>
          <button
            type="button"
            onClick={onDelete}
            disabled={!selectedClipId}
            className="grid h-8 w-8 place-items-center rounded-lg border border-white/8 text-[#A1A8B3] hover:text-red-300 disabled:cursor-not-allowed disabled:opacity-40"
            title="Excluir clipe"
            aria-label="Excluir clipe"
          >
            <Trash2 size={14} />
          </button>
          <label className="flex items-center gap-1.5 text-[10px] text-[#7D8694]">
            <input
              type="checkbox"
              checked={snapEnabled}
              onChange={(event) => onSnapChange(event.target.checked)}
              className="accent-[#9B6DFF]"
            />
            Snap
          </label>
          <label className="flex items-center gap-2 text-[10px] text-[#7D8694]">
            <ZoomIn size={14} />
            Zoom
            <input
              type="range"
              min={0.25}
              max={4}
              step={0.25}
              value={timeline.zoom}
              onChange={(event) => onZoomChange(Number(event.target.value))}
              className="w-28 accent-[#9B6DFF]"
            />
          </label>
        </div>
      </div>

      <div className="flex h-[236px] overflow-auto">
        <div className="sticky left-0 z-30 w-32 shrink-0 border-r border-white/8 bg-[#15181E]" />
        <div className="min-w-full" style={{ width: contentWidth }}>
          <TimelineRuler
            durationInFrames={timeline.durationInFrames}
            fps={fps}
            zoom={timeline.zoom}
            playheadFrame={timeline.playheadFrame}
            onSeekFrame={onSeekFrame}
          />
          {timeline.tracks.map((track) => (
            <TimelineTrack
              key={track.id}
              track={track}
              zoom={timeline.zoom}
              selectedClipId={selectedClipId}
              snapEnabled={snapEnabled}
              onSelectClip={onSelectClip}
              onDropAsset={onDropAsset}
              onMoveStart={onMoveStart}
              onMovePreview={onMovePreview}
              onMoveCommit={onMoveCommit}
              onResizeStart={onResizeStart}
              onResizePreview={onResizePreview}
              onResizeCommit={onResizeCommit}
              onSplit={onSplit}
              onDuplicate={onDuplicate}
              onDelete={onDelete}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
