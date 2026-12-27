"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import type {
  AspectRatio,
  EditorProject,
  EditorSettings,
  ProjectAsset,
} from "@/lib/video-studio/editor-types";
import {
  createDefaultEditorSettings,
  createDefaultTimelineState,
} from "@/lib/video-studio/project-serializer";
import { getAspectRatioDimensions } from "@/lib/video-studio/timeline-utils";
import { useAutosave } from "@/hooks/video-studio/useAutosave";
import { useMediaAssets } from "@/hooks/video-studio/useMediaAssets";
import { useTimeline } from "@/hooks/video-studio/useTimeline";
import { EditorToolbar } from "@/components/video-studio/EditorToolbar";
import { MediaLibrary } from "@/components/video-studio/MediaLibrary";
import {
  PreviewMonitor,
  type PreviewMonitorHandle,
} from "@/components/video-studio/PreviewMonitor";
import { PropertiesPanel } from "@/components/video-studio/PropertiesPanel";
import { Timeline } from "@/components/video-studio/Timeline";
import { ExportDialog } from "@/components/video-studio/ExportDialog";

type EditorShellProps = {
  projectId: string;
  editorProjectId: string;
  projectName: string;
  editorProject: EditorProject | null;
  assets: ProjectAsset[];
};

export function EditorShell({
  projectId,
  editorProjectId,
  projectName,
  editorProject,
  assets: initialAssets,
}: EditorShellProps) {
  const router = useRouter();
  const previewRef = useRef<PreviewMonitorHandle>(null);
  const [settings, setSettings] = useState<EditorSettings>(
    editorProject
      ? {
          aspectRatio: editorProject.aspectRatio,
          width: editorProject.width,
          height: editorProject.height,
          fps: editorProject.fps,
          durationSeconds: editorProject.durationSeconds,
        }
      : createDefaultEditorSettings(),
  );
  const [exportOpen, setExportOpen] = useState(false);
  const [snapEnabled, setSnapEnabled] = useState(true);

  const initialTimeline = useMemo(
    () =>
      editorProject?.timelineData ??
      createDefaultTimelineState(settings.fps),
    [editorProject, settings.fps],
  );
  const timelineEditor = useTimeline(initialTimeline, settings);
  const effectiveSettings = useMemo(
    () => ({
      ...settings,
      durationSeconds:
        timelineEditor.timeline.durationInFrames / settings.fps,
    }),
    [settings, timelineEditor.timeline.durationInFrames],
  );
  const mediaAssets = useMediaAssets({
    projectId,
    editorProjectId,
    initialAssets,
  });
  const autosave = useAutosave(
    editorProjectId,
    timelineEditor.timeline,
    effectiveSettings,
  );

  function handleAspectRatioChange(aspectRatio: AspectRatio) {
    const dimensions = getAspectRatioDimensions(aspectRatio);
    setSettings((current) => ({
      ...current,
      aspectRatio,
      width: dimensions.width,
      height: dimensions.height,
    }));
  }

  function handleDropAsset(
    assetId: string,
    trackId: string,
    startFrame: number,
  ) {
    const asset = mediaAssets.assets.find((item) => item.id === assetId);
    if (asset) timelineEditor.addClip(asset, trackId, startFrame);
  }

  function handleQuickAddAsset(assetId: string, trackId: string) {
    const asset = mediaAssets.assets.find((item) => item.id === assetId);
    if (asset) {
      timelineEditor.addClip(
        asset,
        trackId,
        timelineEditor.timeline.playheadFrame,
      );
    }
  }

  function handleExit() {
    if (
      autosave.dirty &&
      !window.confirm(
        "Há alterações ainda não salvas. Deseja sair do editor?",
      )
    ) {
      return;
    }
    router.push("/dashboard");
  }

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      const target = event.target;
      if (
        target instanceof HTMLElement &&
        (target.matches("input, textarea, select") || target.isContentEditable)
      ) {
        return;
      }

      const command = event.ctrlKey || event.metaKey;
      if (command && event.key.toLocaleLowerCase() === "z") {
        event.preventDefault();
        if (event.shiftKey) timelineEditor.redo();
        else timelineEditor.undo();
        return;
      }
      if (command && event.key.toLocaleLowerCase() === "s") {
        event.preventDefault();
        void autosave.saveNow();
        return;
      }
      if (command && event.key.toLocaleLowerCase() === "d") {
        event.preventDefault();
        timelineEditor.duplicateSelected();
        return;
      }
      if (event.key === "Delete" || event.key === "Backspace") {
        event.preventDefault();
        timelineEditor.deleteSelected();
        return;
      }
      if (event.key.toLocaleLowerCase() === "s") {
        event.preventDefault();
        timelineEditor.splitSelected();
        return;
      }
      if (event.key === " ") {
        event.preventDefault();
        previewRef.current?.playPause();
        return;
      }
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        previewRef.current?.step(-1);
        return;
      }
      if (event.key === "ArrowRight") {
        event.preventDefault();
        previewRef.current?.step(1);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [autosave, timelineEditor]);

  return (
    <main className="flex h-screen min-h-[620px] flex-col overflow-hidden bg-[#0B0D10] text-[#F3F4F6]">
      <EditorToolbar
        projectName={projectName}
        saveStatus={autosave.error || autosave.status}
        canUndo={timelineEditor.canUndo}
        canRedo={timelineEditor.canRedo}
        onUndo={timelineEditor.undo}
        onRedo={timelineEditor.redo}
        onSave={() => void autosave.saveNow()}
        onExport={() => setExportOpen(true)}
        onExit={handleExit}
      />

      <div className="grid min-h-0 flex-1 grid-cols-[260px_minmax(0,1fr)_280px]">
        <MediaLibrary
          assets={mediaAssets.assets}
          loading={mediaAssets.loading}
          error={mediaAssets.error}
          uploadProgress={mediaAssets.uploadProgress}
          isUploading={mediaAssets.isUploading}
          onImport={(files) => void mediaAssets.importFiles(files)}
          onCancelUploads={mediaAssets.cancelUploads}
          onAddAsset={handleQuickAddAsset}
        />
        <PreviewMonitor
          ref={previewRef}
          settings={effectiveSettings}
          timeline={timelineEditor.timeline}
          assets={mediaAssets.assets}
          onAspectRatioChange={handleAspectRatioChange}
          onSeekFrame={timelineEditor.seek}
        />
        <PropertiesPanel
          selectedClip={timelineEditor.selectedClip}
          fps={settings.fps}
          onUpdateClip={timelineEditor.updateSelected}
        />
      </div>

      <Timeline
        timeline={timelineEditor.timeline}
        fps={settings.fps}
        selectedClipId={timelineEditor.selectedClipId}
        snapEnabled={snapEnabled}
        onSeekFrame={timelineEditor.seek}
        onZoomChange={timelineEditor.zoom}
        onSnapChange={setSnapEnabled}
        onSelectClip={timelineEditor.setSelectedClipId}
        onDropAsset={handleDropAsset}
        onMoveStart={timelineEditor.beginTransaction}
        onMovePreview={timelineEditor.previewMove}
        onMoveCommit={timelineEditor.endTransaction}
        onResizeStart={timelineEditor.beginTransaction}
        onResizePreview={timelineEditor.previewResize}
        onResizeCommit={timelineEditor.endTransaction}
        onSplit={timelineEditor.splitSelected}
        onDelete={timelineEditor.deleteSelected}
        onDuplicate={timelineEditor.duplicateSelected}
      />

      <ExportDialog
        open={exportOpen}
        settings={effectiveSettings}
        onClose={() => setExportOpen(false)}
      />
    </main>
  );
}
