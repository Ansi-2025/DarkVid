import type {
  AspectRatio,
  EditorProject,
  EditorSettings,
  TimelineState,
} from "@/lib/video-studio/editor-types";
import {
  getAspectRatioDimensions,
  secondsToFrames,
  validateAspectRatio,
  validateTimelineState,
} from "@/lib/video-studio/timeline-utils";

const trackDefinitions = [
  { id: "track-v1", type: "video", name: "V1 — Vídeo principal" },
  { id: "track-v2", type: "video", name: "V2 — Sobreposição" },
  { id: "track-i1", type: "image", name: "I1 — Imagens" },
  { id: "track-t1", type: "text", name: "T1 — Textos" },
  { id: "track-a1", type: "audio", name: "A1 — Narração" },
  { id: "track-a2", type: "audio", name: "A2 — Música" },
  { id: "track-a3", type: "audio", name: "A3 — Efeitos sonoros" },
] as const;

export function createDefaultTimelineState(fps = 30): TimelineState {
  return {
    version: 2,
    tracks: trackDefinitions.map((track) => ({
      id: track.id,
      type: track.type,
      name: track.name,
      locked: false,
      muted: false,
      visible: true,
      clips: [],
    })),
    playheadFrame: 0,
    durationInFrames: secondsToFrames(30, fps),
    zoom: 1,
  };
}

export function createDefaultEditorSettings(
  aspectRatio: AspectRatio = "16:9",
): EditorSettings {
  const dimensions = getAspectRatioDimensions(aspectRatio);
  return {
    aspectRatio,
    width: dimensions.width,
    height: dimensions.height,
    fps: 30,
    durationSeconds: 30,
  };
}

export function serializeTimelineState(timeline: TimelineState) {
  if (!validateTimelineState(timeline)) {
    throw new Error("Estado da timeline inválido.");
  }
  return JSON.stringify(timeline);
}

export function restoreTimelineState(value: unknown, fps = 30): TimelineState {
  if (typeof value === "string") {
    try {
      return restoreTimelineState(JSON.parse(value), fps);
    } catch {
      return createDefaultTimelineState(fps);
    }
  }
  if (validateTimelineState(value)) return value;

  if (value && typeof value === "object") {
    const legacy = value as {
      version?: number;
      tracks?: Array<{
        id: string;
        type: TimelineState["tracks"][number]["type"];
        name: string;
        locked: boolean;
        muted: boolean;
        visible: boolean;
        clips?: Array<Record<string, unknown>>;
      }>;
      playheadSeconds?: number;
      durationSeconds?: number;
      zoom?: number;
    };
    if (
      legacy.version === 1 &&
      Array.isArray(legacy.tracks) &&
      Number.isFinite(legacy.playheadSeconds) &&
      Number.isFinite(legacy.durationSeconds)
    ) {
      const migrated = createDefaultTimelineState(fps);
      migrated.tracks = legacy.tracks.map((track) => ({
        id: track.id,
        type: track.type,
        name: track.name,
        locked: track.locked,
        muted: track.muted,
        visible: track.visible,
        clips: (track.clips ?? []).map((clip) => {
          const startSeconds = Number(clip.startSeconds ?? 0);
          const durationSeconds = Number(clip.durationSeconds ?? 0);
          const sourceStartSeconds = Number(clip.sourceStartSeconds ?? 0);
          const sourceEndSeconds = Number(clip.sourceEndSeconds ?? 0);
          return {
            ...clip,
            startFrame: secondsToFrames(startSeconds, fps),
            durationInFrames: secondsToFrames(durationSeconds, fps),
            sourceStartFrame: secondsToFrames(sourceStartSeconds, fps),
            sourceDurationInFrames: secondsToFrames(
              sourceEndSeconds - sourceStartSeconds,
              fps,
            ),
          } as TimelineState["tracks"][number]["clips"][number];
        }),
      }));
      migrated.playheadFrame = secondsToFrames(legacy.playheadSeconds ?? 0, fps);
      migrated.durationInFrames = secondsToFrames(legacy.durationSeconds ?? 30, fps);
      migrated.zoom = legacy.zoom ?? 1;
      return migrated;
    }
  }

  return createDefaultTimelineState(fps);
}

export function serializeEditorProject(project: EditorProject) {
  return JSON.stringify({
    id: project.id,
    projectId: project.projectId,
    ownerId: project.ownerId,
    name: project.name,
    aspectRatio: project.aspectRatio,
    width: project.width,
    height: project.height,
    fps: project.fps,
    durationSeconds: project.durationSeconds,
    timelineData: project.timelineData,
    createdAt: project.createdAt,
    updatedAt: project.updatedAt,
  });
}

export function restoreEditorProject(value: unknown): EditorProject | null {
  if (!value || typeof value !== "object") return null;
  const project = value as Partial<EditorProject>;
  if (
    typeof project.id !== "string" ||
    typeof project.projectId !== "string" ||
    typeof project.ownerId !== "string" ||
    typeof project.name !== "string" ||
    !validateAspectRatio(project.aspectRatio) ||
    !Number.isFinite(project.width) ||
    !Number.isFinite(project.height) ||
    !Number.isFinite(project.fps) ||
    !Number.isFinite(project.durationSeconds) ||
    !validateTimelineState(project.timelineData)
  ) {
    return null;
  }
  return project as EditorProject;
}
