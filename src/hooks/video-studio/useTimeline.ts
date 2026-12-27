"use client";

import { useCallback, useMemo, useState } from "react";
import type {
  EditorSettings,
  ProjectAsset,
  TimelineClip,
  TimelineState,
} from "@/lib/video-studio/editor-types";
import {
  addClipToTimeline,
  calculateTimelineDurationInFrames,
  clampPlayheadFrame,
  createClipForAsset,
  deleteClipFromTimeline,
  duplicateClipInTimeline,
  moveClipInTimeline,
  resizeClipInTimeline,
  secondsToFrames,
  splitClipInTimeline,
  updateClipInTimeline,
} from "@/lib/video-studio/timeline-utils";
import { useUndoRedo } from "@/hooks/video-studio/useUndoRedo";

export function useTimeline(
  initialTimeline: TimelineState,
  settings: EditorSettings,
) {
  const history = useUndoRedo(initialTimeline);
  const [selectedClipId, setSelectedClipId] = useState<string | null>(null);
  const [revision, setRevision] = useState(0);

  const timeline = history.present;

  const withDuration = useCallback(
    (value: TimelineState) => ({
      ...value,
      durationInFrames: Math.max(
        secondsToFrames(30, settings.fps),
        calculateTimelineDurationInFrames(value.tracks),
      ),
    }),
    [settings.fps],
  );

  const commitMutation = useCallback(
    (mutator: (current: TimelineState) => TimelineState) => {
      const next = withDuration(mutator(timeline));
      history.commit(next);
      setRevision((value) => value + 1);
    },
    [history, timeline, withDuration],
  );

  const previewMutation = useCallback(
    (mutator: (current: TimelineState) => TimelineState) => {
      const next = withDuration(mutator(timeline));
      history.preview(next);
      setRevision((value) => value + 1);
    },
    [history, timeline, withDuration],
  );

  const addClip = useCallback(
    (asset: ProjectAsset, trackId: string, startFrame: number) => {
      const clip = createClipForAsset(asset, trackId, startFrame, settings);
      if (!clip) return false;
      commitMutation((current) => addClipToTimeline(current, clip, settings.fps));
      setSelectedClipId(clip.id);
      return true;
    },
    [commitMutation, settings],
  );

  const moveClip = useCallback(
    (clipId: string, targetTrackId: string, startFrame: number) => {
      commitMutation((current) =>
        moveClipInTimeline(current, clipId, targetTrackId, startFrame),
      );
    },
    [commitMutation],
  );

  const previewMove = useCallback(
    (clipId: string, targetTrackId: string, startFrame: number) => {
      previewMutation((current) =>
        moveClipInTimeline(current, clipId, targetTrackId, startFrame),
      );
    },
    [previewMutation],
  );

  const resizeClip = useCallback(
    (
      clipId: string,
      startFrame: number,
      durationInFrames: number,
      sourceStartFrame: number,
    ) => {
      commitMutation((current) =>
        resizeClipInTimeline(
          current,
          clipId,
          startFrame,
          durationInFrames,
          sourceStartFrame,
        ),
      );
    },
    [commitMutation],
  );

  const previewResize = useCallback(
    (
      clipId: string,
      startFrame: number,
      durationInFrames: number,
      sourceStartFrame: number,
    ) => {
      previewMutation((current) =>
        resizeClipInTimeline(
          current,
          clipId,
          startFrame,
          durationInFrames,
          sourceStartFrame,
        ),
      );
    },
    [previewMutation],
  );

  const splitSelected = useCallback(() => {
    if (!selectedClipId) return false;
    const next = splitClipInTimeline(
      timeline,
      selectedClipId,
      timeline.playheadFrame,
    );
    if (next === timeline) return false;
    history.commit(withDuration(next));
    setRevision((value) => value + 1);
    return true;
  }, [history, selectedClipId, timeline, withDuration]);

  const deleteSelected = useCallback(() => {
    if (!selectedClipId) return false;
    commitMutation((current) =>
      deleteClipFromTimeline(current, selectedClipId),
    );
    setSelectedClipId(null);
    return true;
  }, [commitMutation, selectedClipId]);

  const duplicateSelected = useCallback(() => {
    if (!selectedClipId) return false;
    commitMutation((current) =>
      duplicateClipInTimeline(current, selectedClipId),
    );
    return true;
  }, [commitMutation, selectedClipId]);

  const updateSelected = useCallback(
    (patch: Partial<TimelineClip>) => {
      if (!selectedClipId) return;
      const currentClip = timeline.tracks
        .flatMap((track) => track.clips)
        .find((clip) => clip.id === selectedClipId);
      const durationInFrames =
        patch.durationInFrames !== undefined && currentClip
          ? Math.min(
              Math.max(
                1,
                currentClip.sourceDurationInFrames -
                  currentClip.sourceStartFrame,
              ),
              Math.max(1, patch.durationInFrames),
            )
          : patch.durationInFrames;
      const nextPatch =
        patch.durationInFrames === undefined
          ? patch
          : { ...patch, durationInFrames };
      commitMutation((current) =>
        updateClipInTimeline(current, selectedClipId, nextPatch),
      );
    },
    [commitMutation, selectedClipId, timeline.tracks],
  );

  const seek = useCallback(
    (frame: number) => {
      history.preview({
        ...timeline,
        playheadFrame: clampPlayheadFrame(frame, timeline.durationInFrames),
      });
      setRevision((value) => value + 1);
    },
    [history, timeline],
  );

  const zoom = useCallback(
    (value: number) => {
      history.preview({ ...timeline, zoom: Math.min(4, Math.max(0.25, value)) });
      setRevision((value) => value + 1);
    },
    [history, timeline],
  );

  const undo = useCallback(() => {
    history.undo();
    setRevision((value) => value + 1);
  }, [history]);

  const redo = useCallback(() => {
    history.redo();
    setRevision((value) => value + 1);
  }, [history]);

  const selectedClip = useMemo(
    () =>
      timeline.tracks
        .flatMap((track) => track.clips)
        .find((clip) => clip.id === selectedClipId) ?? null,
    [selectedClipId, timeline.tracks],
  );

  return {
    timeline,
    selectedClip,
    selectedClipId,
    setSelectedClipId,
    revision,
    addClip,
    moveClip,
    previewMove,
    resizeClip,
    previewResize,
    beginTransaction: history.beginTransaction,
    endTransaction: history.endTransaction,
    splitSelected,
    deleteSelected,
    duplicateSelected,
    updateSelected,
    seek,
    zoom,
    undo,
    redo,
    canUndo: history.canUndo,
    canRedo: history.canRedo,
  };
}
