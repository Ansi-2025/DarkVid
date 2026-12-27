"use client";

import type { TimelineClip as TimelineClipType } from "@/lib/video-studio/editor-types";
import { snapFrame } from "@/lib/video-studio/timeline-utils";
import {
  ContextMenu,
  type ContextMenuItem,
} from "@/components/video-studio/ContextMenu";
import { useState } from "react";

type TimelineClipProps = {
  clip: TimelineClipType;
  zoom: number;
  selected: boolean;
  snapEnabled: boolean;
  onSelect: (clipId: string) => void;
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

export function TimelineClip({
  clip,
  zoom,
  selected,
  snapEnabled,
  onSelect,
  onMoveStart,
  onMovePreview,
  onMoveCommit,
  onResizeStart,
  onResizePreview,
  onResizeCommit,
  onSplit,
  onDuplicate,
  onDelete,
}: TimelineClipProps) {
  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
  } | null>(null);

  const contextMenuItems: ContextMenuItem[] = [
    {
      label: "Dividir no playhead",
      shortcut: "S",
      onClick: onSplit,
    },
    {
      label: "Duplicar clipe",
      shortcut: "Ctrl+D",
      onClick: onDuplicate,
    },
    {
      label: "Excluir clipe",
      shortcut: "Delete",
      danger: true,
      onClick: onDelete,
    },
  ];
  function startMove(event: React.PointerEvent<HTMLDivElement>) {
    if (event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();
    onSelect(clip.id);
    onMoveStart();
    const startX = event.clientX;
    const initialStartFrame = clip.startFrame;
    const initialTrackId = clip.trackId;

    const handleMove = (moveEvent: PointerEvent) => {
      const deltaFrames = Math.round((moveEvent.clientX - startX) / zoom);
      const targetElement = document.elementFromPoint(
        moveEvent.clientX,
        moveEvent.clientY,
      );
      const targetTrackId =
        targetElement?.closest<HTMLElement>("[data-track-id]")?.dataset.trackId ??
        initialTrackId;
      onMovePreview(
        clip.id,
        targetTrackId,
        snapFrame(initialStartFrame + deltaFrames, snapEnabled),
      );
    };

    const handleUp = () => {
      window.removeEventListener("pointermove", handleMove);
      window.removeEventListener("pointerup", handleUp);
      onMoveCommit();
    };

    window.addEventListener("pointermove", handleMove);
    window.addEventListener("pointerup", handleUp);
  }

  function startResize(
    event: React.PointerEvent<HTMLButtonElement>,
    edge: "left" | "right",
  ) {
    if (event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();
    onSelect(clip.id);
    onResizeStart();
    const startX = event.clientX;
    const initialStartFrame = clip.startFrame;
    const initialDuration = clip.durationInFrames;
    const initialSourceStartFrame = clip.sourceStartFrame;

    const handleMove = (moveEvent: PointerEvent) => {
      const deltaFrames = snapFrame(
        Math.round((moveEvent.clientX - startX) / zoom),
        snapEnabled,
      );
      if (edge === "left") {
        const newStartFrame = Math.max(0, initialStartFrame + deltaFrames);
        const newDuration = Math.max(1, initialDuration - deltaFrames);
        const newSourceStartFrame = Math.max(
          0,
          initialSourceStartFrame + deltaFrames,
        );
        onResizePreview(
          clip.id,
          newStartFrame,
          newDuration,
          newSourceStartFrame,
        );
      } else {
        const maxDuration = Math.max(
          1,
          clip.sourceDurationInFrames - clip.sourceStartFrame,
        );
        const newDuration = Math.min(
          maxDuration,
          Math.max(1, initialDuration + deltaFrames),
        );
        onResizePreview(
          clip.id,
          initialStartFrame,
          newDuration,
          initialSourceStartFrame,
        );
      }
    };

    const handleUp = () => {
      window.removeEventListener("pointermove", handleMove);
      window.removeEventListener("pointerup", handleUp);
      onResizeCommit();
    };

    window.addEventListener("pointermove", handleMove);
    window.addEventListener("pointerup", handleUp);
  }

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onSelect(clip.id)}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") onSelect(clip.id);
      }}
      onPointerDown={startMove}
      onContextMenu={(event) => {
        event.preventDefault();
        event.stopPropagation();
        onSelect(clip.id);
        setContextMenu({ x: event.clientX, y: event.clientY });
      }}
      className={`absolute top-2 h-11 cursor-grab overflow-hidden rounded-md border px-2 text-left text-[10px] active:cursor-grabbing ${
        selected
          ? "border-[#A88AFD] bg-[#6E50B8]"
          : "border-[#9B6DFF]/40 bg-[#493A75]"
      }`}
      style={{
        left: clip.startFrame * zoom,
        width: Math.max(clip.durationInFrames * zoom, 28),
      }}
      title={clip.name}
    >
      <button
        type="button"
        aria-label="Aparar início"
        onPointerDown={(event) => startResize(event, "left")}
        className="absolute inset-y-0 left-0 w-2 cursor-ew-resize bg-white/10"
      />
      <span className="block truncate px-2 text-white">{clip.name}</span>
      <button
        type="button"
        aria-label="Aparar fim"
        onPointerDown={(event) => startResize(event, "right")}
        className="absolute inset-y-0 right-0 w-2 cursor-ew-resize bg-white/10"
      />
      {contextMenu && (
        <ContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          items={contextMenuItems}
          onClose={() => setContextMenu(null)}
        />
      )}
    </div>
  );
}
