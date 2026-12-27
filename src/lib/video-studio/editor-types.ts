export type AspectRatio = "9:16" | "16:9" | "1:1" | "4:5";

export type TimelineClipType = "video" | "image" | "audio" | "text";
export type TimelineTrackType = "video" | "image" | "text" | "audio";

export type EditorAssetType = "video" | "image" | "audio";

export type MediaMetadata = {
  durationSeconds?: number;
  width?: number;
  height?: number;
  mimeType?: string;
  fileSize?: number;
  thumbnailPath?: string;
};

export type EditorAsset = {
  id: string;
  editorProjectId: string;
  assetId: string;
  ownerId: string;
  fileName: string;
  fileType: EditorAssetType;
  mimeType: string | null;
  fileSize: number | null;
  storagePath: string;
  metadata: MediaMetadata;
  createdAt: string;
};

export type EditorExport = {
  id: string;
  editorProjectId: string;
  ownerId: string;
  fileName: string;
  format: "mp4" | "webm";
  codec: "h264" | "vp8" | "vp9";
  resolution: string;
  status: "pending" | "rendering" | "ready" | "failed" | "cancelled";
  storagePath: string | null;
  createdAt: string;
};

export type EditorSettings = {
  aspectRatio: AspectRatio;
  width: number;
  height: number;
  fps: number;
  durationSeconds: number;
};

export type TimelinePosition = {
  x: number;
  y: number;
  width: number;
  height: number;
};

export type TextClipSettings = {
  content: string;
  fontFamily: string;
  fontSize: number;
  color: string;
  fontWeight: "normal" | "bold";
  align: "left" | "center" | "right";
  strokeColor?: string;
  strokeWidth?: number;
  shadow?: string;
  animation?: "none" | "fade" | "slide";
};

export type AudioClipSettings = {
  fadeInSeconds: number;
  fadeOutSeconds: number;
  muted: boolean;
};

export type TransitionSettings = {
  type: "cut" | "dissolve" | "fade-black" | "fade-white" | "slide";
  durationSeconds: number;
};

export type TimelineClip = {
  id: string;
  type: TimelineClipType;
  name: string;
  assetId: string | null;
  trackId: string;
  startFrame: number;
  durationInFrames: number;
  sourceStartFrame: number;
  sourceDurationInFrames: number;
  position: TimelinePosition;
  scale: number;
  rotation: number;
  opacity: number;
  volume: number;
  speed: number;
  muted: boolean;
  text?: TextClipSettings;
  audio?: AudioClipSettings;
  transition?: TransitionSettings;
};

export type TimelineTrack = {
  id: string;
  type: TimelineTrackType;
  name: string;
  locked: boolean;
  muted: boolean;
  visible: boolean;
  clips: TimelineClip[];
};

export type TimelineState = {
  version: 2;
  tracks: TimelineTrack[];
  playheadFrame: number;
  durationInFrames: number;
  zoom: number;
};

export type EditorProject = {
  id: string;
  projectId: string;
  ownerId: string;
  name: string;
  aspectRatio: AspectRatio;
  width: number;
  height: number;
  fps: number;
  durationSeconds: number;
  timelineData: TimelineState;
  createdAt: string;
  updatedAt: string;
};

export type ProjectAsset = {
  id: string;
  name: string;
  category: string;
  storage_bucket: string;
  storage_path: string;
  mime_type: string | null;
  size_bytes: number | null;
  created_at: string;
  editor_asset_id?: string;
  metadata?: MediaMetadata;
  signedUrl?: string;
  thumbnailUrl?: string;
};
