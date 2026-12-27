import type {
  AspectRatio,
  EditorSettings,
  ProjectAsset,
  TimelineClip,
  TimelineState,
  TimelineTrack,
} from "@/lib/video-studio/editor-types";

export function secondsToFrames(seconds: number, fps: number) {
  if (!Number.isFinite(seconds) || !Number.isFinite(fps) || fps <= 0) return 0;
  return Math.max(0, Math.round(seconds * fps));
}

export function framesToSeconds(frames: number, fps: number) {
  if (!Number.isFinite(frames) || !Number.isFinite(fps) || fps <= 0) return 0;
  return Math.max(0, frames / fps);
}

export function getClipEndFrame(clip: TimelineClip) {
  return clip.startFrame + clip.durationInFrames;
}

export function calculateTimelineDurationInFrames(tracks: TimelineTrack[]) {
  return tracks.reduce(
    (duration, track) =>
      Math.max(
        duration,
        track.clips.reduce(
          (trackDuration, clip) =>
            Math.max(trackDuration, getClipEndFrame(clip)),
          0,
        ),
      ),
    0,
  );
}

export function clampPlayheadFrame(frame: number, durationInFrames: number) {
  if (!Number.isFinite(frame)) return 0;
  return Math.min(
    Math.max(Math.round(frame), 0),
    Math.max(Math.round(durationInFrames), 0),
  );
}

export function validateTimelineClip(clip: TimelineClip) {
  return (
    typeof clip.id === "string" &&
    clip.id.length > 0 &&
    typeof clip.trackId === "string" &&
    clip.trackId.length > 0 &&
    Number.isInteger(clip.startFrame) &&
    clip.startFrame >= 0 &&
    Number.isInteger(clip.durationInFrames) &&
    clip.durationInFrames > 0 &&
    Number.isInteger(clip.sourceStartFrame) &&
    clip.sourceStartFrame >= 0 &&
    Number.isInteger(clip.sourceDurationInFrames) &&
    clip.sourceDurationInFrames > 0 &&
    Number.isFinite(clip.speed) &&
    clip.speed > 0 &&
    clip.opacity >= 0 &&
    clip.opacity <= 1 &&
    clip.volume >= 0 &&
    clip.volume <= 1
  );
}

export function validateTimelineState(value: unknown): value is TimelineState {
  if (!value || typeof value !== "object") return false;
  const timeline = value as Partial<TimelineState>;
  if (
    timeline.version !== 2 ||
    !Array.isArray(timeline.tracks) ||
    !Number.isInteger(timeline.playheadFrame) ||
    !Number.isInteger(timeline.durationInFrames) ||
    !Number.isFinite(timeline.zoom)
  ) {
    return false;
  }

  return timeline.tracks.every(
    (track) =>
      typeof track.id === "string" &&
      typeof track.name === "string" &&
      Array.isArray(track.clips) &&
      track.clips.every(validateTimelineClip),
  );
}

export function getAssetMediaType(asset: ProjectAsset) {
  const mime = asset.mime_type?.toLocaleLowerCase() ?? "";
  if (mime.startsWith("video/")) return "video";
  if (mime.startsWith("image/")) return "image";
  if (mime.startsWith("audio/")) return "audio";
  return null;
}

export function canClipUseTrack(
  clipType: TimelineClip["type"],
  trackType: TimelineTrack["type"],
) {
  if (clipType === "video") return trackType === "video";
  if (clipType === "image") return trackType === "image";
  if (clipType === "audio") return trackType === "audio";
  return trackType === "text";
}

export function createClipForAsset(
  asset: ProjectAsset,
  trackId: string,
  startFrame: number,
  settings: EditorSettings,
): TimelineClip | null {
  const type = getAssetMediaType(asset);
  if (!type) return null;

  const sourceDurationInFrames =
    type === "image"
      ? secondsToFrames(5, settings.fps)
      : secondsToFrames(asset.metadata?.durationSeconds ?? 5, settings.fps);

  return {
    id: crypto.randomUUID(),
    type,
    name: asset.name,
    assetId: asset.id,
    trackId,
    startFrame: Math.max(0, Math.round(startFrame)),
    durationInFrames: sourceDurationInFrames,
    sourceStartFrame: 0,
    sourceDurationInFrames,
    position: {
      x: 0,
      y: 0,
      width: settings.width,
      height: settings.height,
    },
    scale: 1,
    rotation: 0,
    opacity: 1,
    volume: 1,
    speed: 1,
    muted: false,
  };
}

export function addClipToTimeline(
  timeline: TimelineState,
  clip: TimelineClip,
  fps: number,
) {
  const track = timeline.tracks.find((item) => item.id === clip.trackId);
  if (!track || !canClipUseTrack(clip.type, track.type)) return timeline;

  const tracks = timeline.tracks.map((item) =>
    item.id === track.id ? { ...item, clips: [...item.clips, clip] } : item,
  );
  const durationInFrames = Math.max(
    secondsToFrames(30, fps),
    calculateTimelineDurationInFrames(tracks),
  );
  return { ...timeline, tracks, durationInFrames };
}

export function moveClipInTimeline(
  timeline: TimelineState,
  clipId: string,
  targetTrackId: string,
  startFrame: number,
) {
  const sourceTrack = timeline.tracks.find((track) =>
    track.clips.some((clip) => clip.id === clipId),
  );
  const clip = sourceTrack?.clips.find((item) => item.id === clipId);
  const targetTrack = timeline.tracks.find((track) => track.id === targetTrackId);
  if (
    !sourceTrack ||
    !clip ||
    !targetTrack ||
    !canClipUseTrack(clip.type, targetTrack.type)
  ) {
    return timeline;
  }

  const movedClip = {
    ...clip,
    trackId: targetTrackId,
    startFrame: Math.max(0, Math.round(startFrame)),
  };
  const tracks = timeline.tracks.map((track) => {
    const withoutClip = track.clips.filter((item) => item.id !== clipId);
    if (track.id === targetTrackId) {
      return {
        ...track,
        clips: [...withoutClip, movedClip].sort(
          (left, right) => left.startFrame - right.startFrame,
        ),
      };
    }
    return { ...track, clips: withoutClip };
  });
  return { ...timeline, tracks };
}

export function resizeClipInTimeline(
  timeline: TimelineState,
  clipId: string,
  startFrame: number,
  durationInFrames: number,
  sourceStartFrame: number,
) {
  const tracks = timeline.tracks.map((track) => ({
    ...track,
    clips: track.clips.map((clip) =>
      clip.id === clipId
        ? {
            ...clip,
            startFrame: Math.max(0, Math.round(startFrame)),
            durationInFrames: Math.max(1, Math.round(durationInFrames)),
            sourceStartFrame: Math.max(0, Math.round(sourceStartFrame)),
          }
        : clip,
    ),
  }));
  return { ...timeline, tracks };
}

export function splitClipInTimeline(
  timeline: TimelineState,
  clipId: string,
  playheadFrame: number,
) {
  const sourceTrack = timeline.tracks.find((track) =>
    track.clips.some((clip) => clip.id === clipId),
  );
  const clip = sourceTrack?.clips.find((item) => item.id === clipId);
  if (!clip) return timeline;

  const splitFrame = Math.round(playheadFrame);
  const firstDuration = splitFrame - clip.startFrame;
  const secondDuration = getClipEndFrame(clip) - splitFrame;
  if (firstDuration < 1 || secondDuration < 1) return timeline;

  const firstClip = { ...clip, durationInFrames: firstDuration };
  const secondClip = {
    ...clip,
    id: crypto.randomUUID(),
    startFrame: splitFrame,
    durationInFrames: secondDuration,
    sourceStartFrame: clip.sourceStartFrame + firstDuration,
  };

  const tracks = timeline.tracks.map((track) =>
    track.id === sourceTrack?.id
      ? {
          ...track,
          clips: track.clips
            .flatMap((item) =>
              item.id === clipId ? [firstClip, secondClip] : [item],
            )
            .sort((left, right) => left.startFrame - right.startFrame),
        }
      : track,
  );
  return { ...timeline, tracks };
}

export function duplicateClipInTimeline(
  timeline: TimelineState,
  clipId: string,
) {
  const sourceTrack = timeline.tracks.find((track) =>
    track.clips.some((clip) => clip.id === clipId),
  );
  const clip = sourceTrack?.clips.find((item) => item.id === clipId);
  if (!sourceTrack || !clip) return timeline;

  const duplicate = {
    ...clip,
    id: crypto.randomUUID(),
    startFrame: getClipEndFrame(clip),
  };
  const tracks = timeline.tracks.map((track) =>
    track.id === sourceTrack.id
      ? {
          ...track,
          clips: [...track.clips, duplicate].sort(
            (left, right) => left.startFrame - right.startFrame,
          ),
        }
      : track,
  );
  return { ...timeline, tracks };
}

export function deleteClipFromTimeline(
  timeline: TimelineState,
  clipId: string,
) {
  return {
    ...timeline,
    tracks: timeline.tracks.map((track) => ({
      ...track,
      clips: track.clips.filter((clip) => clip.id !== clipId),
    })),
  };
}

export function updateClipInTimeline(
  timeline: TimelineState,
  clipId: string,
  patch: Partial<TimelineClip>,
) {
  return {
    ...timeline,
    tracks: timeline.tracks.map((track) => ({
      ...track,
      clips: track.clips.map((clip) =>
        clip.id === clipId ? { ...clip, ...patch, id: clip.id } : clip,
      ),
    })),
  };
}

export function snapFrame(frame: number, enabled: boolean, snapEveryFrames = 5) {
  if (!enabled) return Math.round(frame);
  return Math.round(frame / snapEveryFrames) * snapEveryFrames;
}

export function validateAspectRatio(value: unknown): value is AspectRatio {
  return value === "9:16" || value === "16:9" || value === "1:1" || value === "4:5";
}

export function getAspectRatioDimensions(aspectRatio: AspectRatio) {
  const dimensions: Record<AspectRatio, { width: number; height: number }> = {
    "9:16": { width: 1080, height: 1920 },
    "16:9": { width: 1920, height: 1080 },
    "1:1": { width: 1080, height: 1080 },
    "4:5": { width: 1080, height: 1350 },
  };
  return dimensions[aspectRatio];
}
