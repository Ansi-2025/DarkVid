"use client";

import { Lock, Volume2, VolumeX } from "lucide-react";
import type { TimelineTrack as TimelineTrackType } from "@/lib/video-studio/editor-types";
import { snapFrame } from "@/lib/video-studio/timeline-utils";
import { TimelineClip } from "@/components/video-studio/TimelineClip";

type TimelineTrackProps = {
  track: TimelineTrackType;
  zoom: number;
  selectedClipId: string | null;
  snapEnabled: boolean;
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
  onDuplicate: () => void;
  onDelete: () => void;
};

export function TimelineTrack({
  track,
  zoom,
  selectedClipId,
  snapEnabled,
  onSelectClip,
  onDropAsset,
  onMoveStart,
  onMovePreview,
  onMoveCommit,
  onResizeStart,
  onResizePreview,
  onResizeCommit,
  onSplit,
  onDuplicate,
  onDelete,
}: TimelineTrackProps) {
  function handleDrop(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault();
    const assetId = event.dataTransfer.getData("application/x-feranix-asset");
    if (!assetId) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const frame = snapFrame(
      Math.round((event.clientX - bounds.left) / zoom),
      snapEnabled,
    );
    onDropAsset(assetId, track.id, frame);
  }

  return (
    <div className="flex h-16 border-b border-white/8">
      <div className="sticky left-0 z-20 flex w-32 shrink-0 items-center gap-2 border-r border-white/8 bg-[#15181E] px-3">
        <span className="truncate text-xs text-[#C9CDD5]">{track.name}</span>
        {track.locked ? (
          <Lock size={12} className="ml-auto text-[#6F7783]" />
        ) : track.muted ? (
          <VolumeX size={12} className="ml-auto text-[#6F7783]" />
        ) : (
          <Volume2 size={12} className="ml-auto text-[#6F7783]" />
        )}
      </div>
      <div
        data-track-id={track.id}
        onDragOver={(event) => event.preventDefault()}
        onDrop={handleDrop}
        className="relative min-w-full bg-[#101318]"
        style={{ width: "100%" }}
      >
        {track.clips.map((clip) => (
          <TimelineClip
            key={clip.id}
            clip={clip}
            zoom={zoom}
            selected={selectedClipId === clip.id}
            snapEnabled={snapEnabled}
            onSelect={onSelectClip}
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
  );
}
