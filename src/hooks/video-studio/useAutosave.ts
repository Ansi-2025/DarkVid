"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type {
  EditorSettings,
  TimelineState,
} from "@/lib/video-studio/editor-types";

type SaveStatus = "Persistência preparada" | "Salvando..." | "Salvo" | "Erro ao salvar";

export function useAutosave(
  editorProjectId: string,
  timeline: TimelineState,
  settings: EditorSettings,
) {
  const [status, setStatus] = useState<SaveStatus>("Persistência preparada");
  const [dirty, setDirty] = useState(false);
  const [error, setError] = useState("");
  const timelineRef = useRef(timeline);
  const settingsRef = useRef(settings);
  const initialRef = useRef(true);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const revisionRef = useRef(0);
  const saveInProgressRef = useRef(false);
  const pendingSaveRef = useRef(false);

  useEffect(() => {
    timelineRef.current = timeline;
    settingsRef.current = settings;
  }, [settings, timeline]);

  const performSave = useCallback(async () => {
    if (!editorProjectId) return;
    if (saveInProgressRef.current) {
      pendingSaveRef.current = true;
      return;
    }

    saveInProgressRef.current = true;
    const capturedRevision = revisionRef.current;
    const capturedTimeline = timelineRef.current;
    const capturedSettings = settingsRef.current;
    setStatus("Salvando...");
    setError("");

    try {
      const supabase = createClient();
      if (!supabase) throw new Error("Supabase não configurado.");

      const { error: saveError } = await supabase
        .from("editor_projects")
        .update({
          aspect_ratio: capturedSettings.aspectRatio,
          width: capturedSettings.width,
          height: capturedSettings.height,
          fps: capturedSettings.fps,
          duration_seconds: capturedTimeline.durationInFrames / capturedSettings.fps,
          timeline_data: capturedTimeline,
        })
        .eq("id", editorProjectId);

      if (saveError) throw saveError;
      if (revisionRef.current === capturedRevision) {
        setDirty(false);
      }
      setStatus("Salvo");
    } catch (saveError) {
      setDirty(true);
      setStatus("Erro ao salvar");
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Não foi possível salvar o projeto.",
      );
    } finally {
      saveInProgressRef.current = false;
    }
  }, [editorProjectId]);

  const saveNow = useCallback(async () => {
    if (saveInProgressRef.current) {
      pendingSaveRef.current = true;
      return;
    }
    await performSave();
    if (pendingSaveRef.current) {
      pendingSaveRef.current = false;
      await performSave();
    }
  }, [performSave]);

  useEffect(() => {
    if (initialRef.current) {
      initialRef.current = false;
      return;
    }

    revisionRef.current += 1;
    setDirty(true);
    setStatus("Salvando...");
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      void saveNow();
    }, 900);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [saveNow, settings, timeline]);

  return {
    status,
    dirty,
    error,
    saveNow,
  };
}
