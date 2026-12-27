"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type {
  MediaMetadata,
  ProjectAsset,
} from "@/lib/video-studio/editor-types";
import {
  detectBrowserCapabilities,
  type BrowserCapabilities,
} from "@/lib/video-studio/browser-capabilities";
import {
  extractMediaMetadata,
  uploadBlobWithProgress,
  validateMediaFile,
} from "@/lib/video-studio/media-utils";

type UploadProgress = {
  fileName: string;
  percent: number;
  status: "uploading" | "processing" | "complete" | "error";
};

type UseMediaAssetsOptions = {
  projectId: string;
  editorProjectId: string;
  initialAssets: ProjectAsset[];
};

function safeFileName(name: string) {
  return name.replace(/[^\w.-]+/g, "_");
}

export function useMediaAssets({
  projectId,
  editorProjectId,
  initialAssets,
}: UseMediaAssetsOptions) {
  const [assets, setAssets] = useState<ProjectAsset[]>(initialAssets);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [uploadProgress, setUploadProgress] = useState<Record<string, UploadProgress>>({});
  const capabilitiesRef = useRef<BrowserCapabilities | null>(null);
  const xhrRef = useRef<Set<XMLHttpRequest>>(new Set());

  const createSignedUrls = useCallback(async (items: ProjectAsset[]) => {
    const supabase = createClient();
    if (!supabase) return items;

    return Promise.all(
      items.map(async (asset) => {
        const [fileUrl, thumbnailUrl] = await Promise.all([
          supabase.storage
            .from(asset.storage_bucket)
            .createSignedUrl(asset.storage_path, 3600),
          asset.metadata?.thumbnailPath
            ? supabase.storage
                .from(asset.storage_bucket)
                .createSignedUrl(asset.metadata.thumbnailPath, 3600)
            : Promise.resolve({ data: null, error: null }),
        ]);
        return {
          ...asset,
          signedUrl: fileUrl.data?.signedUrl,
          thumbnailUrl: thumbnailUrl.data?.signedUrl,
        };
      }),
    );
  }, []);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const supabase = createClient();
      if (!supabase) throw new Error("Supabase não configurado.");
      const [assetResult, editorAssetResult] = await Promise.all([
        supabase
          .from("assets")
          .select("*")
          .eq("project_id", projectId)
          .order("created_at", { ascending: false }),
        supabase
          .from("editor_assets")
          .select("id, asset_id, metadata")
          .eq("editor_project_id", editorProjectId),
      ]);
      if (assetResult.error) throw assetResult.error;
      if (editorAssetResult.error) throw editorAssetResult.error;

      const metadataMap = new Map(
        (editorAssetResult.data ?? []).map((row) => [
          row.asset_id,
          {
            editor_asset_id: row.id,
            metadata: row.metadata as MediaMetadata,
          },
        ]),
      );
      const items = (assetResult.data ?? []).map((asset) => ({
        ...asset,
        ...metadataMap.get(asset.id),
      })) as ProjectAsset[];
      setAssets(await createSignedUrls(items));
    } catch (refreshError) {
      setError(
        refreshError instanceof Error
          ? refreshError.message
          : "Não foi possível carregar a biblioteca.",
      );
    } finally {
      setLoading(false);
    }
  }, [createSignedUrls, editorProjectId, projectId]);

  useEffect(() => {
    let cancelled = false;
    void createSignedUrls(initialAssets).then((items) => {
      if (!cancelled) setAssets(items);
    });
    return () => {
      cancelled = true;
    };
  }, [createSignedUrls, initialAssets]);

  const importFiles = useCallback(
    async (files: File[]) => {
      if (files.length === 0) return;
      setError("");
      const capabilities =
        capabilitiesRef.current ?? (await detectBrowserCapabilities());
      capabilitiesRef.current = capabilities;

      const supabase = createClient();
      if (!supabase) {
        setError("Supabase não configurado.");
        return;
      }

      const {
        data: sessionData,
        error: sessionError,
      } = await supabase.auth.getSession();
      if (sessionError || !sessionData.session) {
        setError(sessionError?.message || "Entre na sua conta para importar mídias.");
        return;
      }

      const ownerId = sessionData.session.user.id;
      await Promise.all(
        files.map(async (file) => {
          const progressKey = `${file.name}-${file.lastModified}`;
          setUploadProgress((current) => ({
            ...current,
            [progressKey]: {
              fileName: file.name,
              percent: 0,
              status: "processing",
            },
          }));

          let objectPath = "";
          let thumbnailPath = "";
          let assetId = "";
          try {
            const validation = validateMediaFile(file, capabilities);
            const extracted = await extractMediaMetadata(file, validation.kind);
            const metadata: MediaMetadata = {
              ...extracted.metadata,
              mimeType: validation.mimeType,
              fileSize: file.size,
            };

            objectPath = `${ownerId}/media/${crypto.randomUUID()}-${safeFileName(file.name)}`;
            const signedUpload = await supabase.storage
              .from("feranix-assets")
              .createSignedUploadUrl(objectPath);
            if (signedUpload.error || !signedUpload.data) {
              throw signedUpload.error ?? new Error("Não foi possível preparar o upload.");
            }

            setUploadProgress((current) => ({
              ...current,
              [progressKey]: {
                fileName: file.name,
                percent: 0,
                status: "uploading",
              },
            }));
            await uploadBlobWithProgress(
              signedUpload.data.signedUrl,
              file,
              file.name,
              (percent) =>
                setUploadProgress((current) => ({
                  ...current,
                  [progressKey]: {
                    fileName: file.name,
                    percent,
                    status: "uploading",
                  },
                })),
              (xhr) => xhrRef.current.add(xhr),
            );

            if (extracted.thumbnailBlob) {
              thumbnailPath = `${ownerId}/thumbnails/${crypto.randomUUID()}.jpg`;
              const thumbnailUpload = await supabase.storage
                .from("feranix-assets")
                .upload(thumbnailPath, extracted.thumbnailBlob, {
                  contentType: "image/jpeg",
                  upsert: false,
                });
              if (thumbnailUpload.error) throw thumbnailUpload.error;
              metadata.thumbnailPath = thumbnailPath;
            }

            const assetInsert = await supabase
              .from("assets")
              .insert({
                owner_id: ownerId,
                project_id: projectId,
                name: file.name,
                category: "Projeto",
                storage_bucket: "feranix-assets",
                storage_path: objectPath,
                mime_type: validation.mimeType,
                size_bytes: file.size,
              })
              .select("id")
              .single();
            if (assetInsert.error || !assetInsert.data) {
              throw assetInsert.error ?? new Error("Não foi possível registrar o arquivo.");
            }
            assetId = assetInsert.data.id;

            const editorAssetInsert = await supabase
              .from("editor_assets")
              .insert({
                editor_project_id: editorProjectId,
                asset_id: assetInsert.data.id,
                owner_id: ownerId,
                metadata,
              })
              .select("id")
              .single();
            if (editorAssetInsert.error || !editorAssetInsert.data) {
              throw editorAssetInsert.error ?? new Error("Não foi possível registrar os metadados.");
            }

            const asset: ProjectAsset = {
              id: assetInsert.data.id,
              name: file.name,
              category: "Projeto",
              storage_bucket: "feranix-assets",
              storage_path: objectPath,
              mime_type: validation.mimeType,
              size_bytes: file.size,
              created_at: new Date().toISOString(),
              editor_asset_id: editorAssetInsert.data.id,
              metadata,
            };
            const [withUrls] = await createSignedUrls([asset]);
            setAssets((current) => [withUrls, ...current]);
            setUploadProgress((current) => ({
              ...current,
              [progressKey]: {
                fileName: file.name,
                percent: 100,
                status: "complete",
              },
            }));
          } catch (importError) {
            if (assetId) {
              await supabase.from("assets").delete().eq("id", assetId);
            }
            if (objectPath) {
              await supabase.storage.from("feranix-assets").remove([objectPath]);
            }
            if (thumbnailPath) {
              await supabase.storage.from("feranix-assets").remove([thumbnailPath]);
            }
            setError(
              importError instanceof Error
                ? importError.message
                : "Não foi possível importar a mídia.",
            );
            setUploadProgress((current) => ({
              ...current,
              [progressKey]: {
                fileName: file.name,
                percent: 0,
                status: "error",
              },
            }));
          } finally {
            xhrRef.current.clear();
          }
        }),
      );
    },
    [createSignedUrls, editorProjectId, projectId],
  );

  const cancelUploads = useCallback(() => {
    xhrRef.current.forEach((xhr) => xhr.abort());
    xhrRef.current.clear();
  }, []);

  const isUploading = Object.values(uploadProgress).some(
    (item) => item.status === "uploading" || item.status === "processing",
  );

  return {
    assets,
    loading,
    error,
    uploadProgress,
    isUploading,
    importFiles,
    cancelUploads,
    refresh,
  };
}
