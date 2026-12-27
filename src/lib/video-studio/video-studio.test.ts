import { describe, expect, it } from "vitest";
import type {
  EditorProject,
  TimelineClip,
  TimelineState,
} from "@/lib/video-studio/editor-types";
import {
  addClipToTimeline,
  calculateTimelineDurationInFrames,
  deleteClipFromTimeline,
  duplicateClipInTimeline,
  framesToSeconds,
  moveClipInTimeline,
  resizeClipInTimeline,
  secondsToFrames,
  splitClipInTimeline,
  validateTimelineState,
} from "@/lib/video-studio/timeline-utils";
import {
  createDefaultTimelineState,
  restoreEditorProject,
  restoreTimelineState,
  serializeEditorProject,
  serializeTimelineState,
} from "@/lib/video-studio/project-serializer";

function createClip(overrides: Partial<TimelineClip> = {}): TimelineClip {
  return {
    id: "clip-1",
    type: "video",
    name: "Vídeo principal",
    assetId: "asset-1",
    trackId: "track-v1",
    startFrame: 60,
    durationInFrames: 150,
    sourceStartFrame: 0,
    sourceDurationInFrames: 150,
    position: { x: 0, y: 0, width: 1920, height: 1080 },
    scale: 1,
    rotation: 0,
    opacity: 1,
    volume: 1,
    speed: 1,
    muted: false,
    ...overrides,
  };
}

describe("timeline utilities", () => {
  it("converts seconds and frames using the project FPS", () => {
    expect(secondsToFrames(2.5, 30)).toBe(75);
    expect(framesToSeconds(75, 30)).toBe(2.5);
  });

  it("calculates the longest track duration", () => {
    const timeline = createDefaultTimelineState();
    timeline.tracks[0].clips = [
      createClip({ startFrame: 30, durationInFrames: 120 }),
      createClip({ id: "clip-2", startFrame: 240, durationInFrames: 90 }),
    ];
    timeline.tracks[1].clips = [
      createClip({
        id: "clip-3",
        trackId: "track-v2",
        startFrame: 150,
        durationInFrames: 180,
      }),
    ];

    expect(calculateTimelineDurationInFrames(timeline.tracks)).toBe(330);
  });

  it("validates timeline clips and rejects invalid durations", () => {
    const timeline = createDefaultTimelineState();
    timeline.tracks[0].clips = [createClip()];
    expect(validateTimelineState(timeline)).toBe(true);

    timeline.tracks[0].clips = [createClip({ durationInFrames: 0 })];
    expect(validateTimelineState(timeline)).toBe(false);
  });

  it("adds, moves, and resizes clips in frame units", () => {
    let timeline = createDefaultTimelineState();
    const clip = createClip();
    timeline = addClipToTimeline(timeline, clip, 30);
    timeline = moveClipInTimeline(timeline, clip.id, "track-v2", 90);
    timeline = resizeClipInTimeline(timeline, clip.id, 90, 100, 10);

    const moved = timeline.tracks
      .flatMap((track) => track.clips)
      .find((item) => item.id === clip.id);
    expect(moved?.trackId).toBe("track-v2");
    expect(moved?.startFrame).toBe(90);
    expect(moved?.durationInFrames).toBe(100);
    expect(moved?.sourceStartFrame).toBe(10);
  });

  it("splits a clip while preserving source continuity", () => {
    const timeline = createDefaultTimelineState();
    timeline.tracks[0].clips = [createClip()];
    const split = splitClipInTimeline(timeline, "clip-1", 120);
    const clips = split.tracks[0].clips;

    expect(clips).toHaveLength(2);
    expect(clips[0].durationInFrames).toBe(60);
    expect(clips[1].startFrame).toBe(120);
    expect(clips[1].sourceStartFrame).toBe(60);
  });

  it("duplicates and deletes clips without changing the original", () => {
    const timeline = createDefaultTimelineState();
    timeline.tracks[0].clips = [createClip()];
    const duplicated = duplicateClipInTimeline(timeline, "clip-1");
    expect(duplicated.tracks[0].clips).toHaveLength(2);
    expect(duplicated.tracks[0].clips[1].startFrame).toBe(210);

    const deleted = deleteClipFromTimeline(duplicated, "clip-1");
    expect(deleted.tracks[0].clips).toHaveLength(1);
    expect(deleted.tracks[0].clips[0].id).not.toBe("clip-1");
  });
});

describe("project serialization", () => {
  it("round-trips a valid timeline state", () => {
    const timeline = createDefaultTimelineState();
    timeline.tracks[0].clips = [createClip()];

    const serialized = serializeTimelineState(timeline);
    expect(restoreTimelineState(serialized)).toEqual(timeline);
  });

  it("falls back to a valid default for malformed timeline data", () => {
    expect(validateTimelineState(restoreTimelineState("{invalid-json"))).toBe(true);
  });

  it("serializes and restores an editor project", () => {
    const timeline: TimelineState = createDefaultTimelineState();
    timeline.tracks[0].clips = [createClip()];
    const project: EditorProject = {
      id: "editor-project-1",
      projectId: "project-1",
      ownerId: "owner-1",
      name: "Projeto de edição",
      aspectRatio: "9:16",
      width: 1080,
      height: 1920,
      fps: 30,
      durationSeconds: 30,
      timelineData: timeline,
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
    };

    const restored = restoreEditorProject(JSON.parse(serializeEditorProject(project)));
    expect(restored).toEqual(project);
  });
});
