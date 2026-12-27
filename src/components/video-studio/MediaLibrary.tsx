"use client";

import { useMemo, useRef, useState } from "react";
import {
  AudioLines,
  FileText,
  Image as ImageIcon,
  Import,
  Search,
  Video,
  X,
} from "lucide-react";
import {
  ContextMenu,
  type ContextMenuItem,
} from "@/components/video-studio/ContextMenu";
import type { ProjectAsset } from "@/lib/video-studio/editor-types";
import {
  formatDuration,
  formatFileSize,
} from "@/lib/video-studio/media-utils";

type MediaTab = "all" | "video" | "image" | "audio" | "text";

type UploadProgress = {
  fileName: string;
  percent: number;
  status: "uploading" | "processing" | "complete" | "error";
};

type MediaLibraryProps = {
  assets: ProjectAsset[];
  loading: boolean;
  error: string;
  uploadProgress: Record<string, UploadProgress>;
  isUploading: boolean;
  onImport: (files: File[]) => void;
  onCancelUploads: () => void;
  onAddAsset: (assetId: string, trackId: string) => void;
};

function assetKind(asset: ProjectAsset): Exclude<MediaTab, "all" | "text"> | "other" {
  const mime = asset.mime_type?.toLocaleLowerCase() ?? "";
  if (mime.startsWith("video/")) return "video";
  if (mime.startsWith("image/")) return "image";
  if (mime.startsWith("audio/")) return "audio";
  return "other";
}

export function MediaLibrary({
  assets,
  loading,
  error,
  uploadProgress,
  isUploading,
  onImport,
  onCancelUploads,
  onAddAsset,
}: MediaLibraryProps) {
  const fileInput = useRef<HTMLInputElement>(null);
  const [tab, setTab] = useState<MediaTab>("all");
  const [search, setSearch] = useState("");
  const [dragOver, setDragOver] = useState(false);
  const [contextMenu, setContextMenu] = useState<{
    asset: ProjectAsset;
    x: number;
    y: number;
  } | null>(null);

  const filtered = useMemo(() => {
    const term = search.trim().toLocaleLowerCase();
    return assets.filter((asset) => {
      const kind = assetKind(asset);
      const tabMatches =
        tab === "all" || (tab === "text" ? false : kind === tab);
      return (
        tabMatches &&
        (!term ||
          asset.name.toLocaleLowerCase().includes(term) ||
          asset.category.toLocaleLowerCase().includes(term))
      );
    });
  }, [assets, search, tab]);

  const tabs: Array<{ value: MediaTab; label: string }> = [
    { value: "all", label: "Todos" },
    { value: "video", label: "Vídeos" },
    { value: "image", label: "Imagens" },
    { value: "audio", label: "Áudios" },
    { value: "text", label: "Textos" },
  ];

  function handleFiles(files: FileList | null) {
    if (!files) return;
    onImport(Array.from(files));
  }

  function getContextMenuItems(asset: ProjectAsset): ContextMenuItem[] {
    const kind = assetKind(asset);
    if (kind === "image") {
      return [
        {
          label: "Adicionar à I1 — Imagens",
          shortcut: "Duplo clique",
          onClick: () => onAddAsset(asset.id, "track-i1"),
        },
      ];
    }
    if (kind === "video") {
      return [
        {
          label: "Adicionar ao V1 — Vídeo principal",
          shortcut: "Duplo clique",
          onClick: () => onAddAsset(asset.id, "track-v1"),
        },
        {
          label: "Adicionar ao V2 — Sobreposição",
          onClick: () => onAddAsset(asset.id, "track-v2"),
        },
      ];
    }
    if (kind === "audio") {
      return [
        {
          label: "Adicionar à A1 — Narração",
          shortcut: "Duplo clique",
          onClick: () => onAddAsset(asset.id, "track-a1"),
        },
        {
          label: "Adicionar à A2 — Música",
          onClick: () => onAddAsset(asset.id, "track-a2"),
        },
        {
          label: "Adicionar à A3 — Efeitos sonoros",
          onClick: () => onAddAsset(asset.id, "track-a3"),
        },
      ];
    }
    return [];
  }

  return (
    <aside
      className={`flex min-h-0 flex-col border-r border-white/8 bg-[#15181E] ${
        dragOver ? "ring-1 ring-inset ring-[#9B6DFF]" : ""
      }`}
      onDragOver={(event) => {
        event.preventDefault();
        setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(event) => {
        event.preventDefault();
        setDragOver(false);
        handleFiles(event.dataTransfer.files);
      }}
    >
      <div className="border-b border-white/8 p-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold">Biblioteca de mídia</h2>
          <button
            type="button"
            onClick={() => fileInput.current?.click()}
            className="grid h-8 w-8 place-items-center rounded-lg border border-white/8 text-[#A1A8B3] hover:bg-white/[0.05]"
            aria-label="Importar mídia"
          >
            <Import size={15} />
          </button>
          <input
            ref={fileInput}
            type="file"
            multiple
            accept=".mp4,.webm,.mov,.png,.jpg,.jpeg,.webp,.mp3,.wav,.m4a"
            className="hidden"
            onChange={(event) => {
              handleFiles(event.currentTarget.files);
              event.currentTarget.value = "";
            }}
          />
        </div>
        <label className="relative mt-3 block">
          <Search
            size={14}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-[#7D8694]"
          />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Buscar mídia"
            className="h-9 w-full rounded-lg border border-white/8 bg-[#0F1115] pl-9 pr-3 text-xs outline-none focus:border-[#9B6DFF]"
          />
        </label>
      </div>

      <div className="flex gap-1 overflow-x-auto border-b border-white/8 px-3 py-2">
        {tabs.map((item) => (
          <button
            key={item.value}
            type="button"
            onClick={() => setTab(item.value)}
            className={`h-8 shrink-0 rounded-lg px-3 text-xs ${
              tab === item.value
                ? "bg-[#9B6DFF]/15 text-[#B59AFF]"
                : "text-[#A1A8B3] hover:bg-white/[0.04]"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {error && (
        <p role="alert" className="m-3 rounded-lg bg-red-500/10 px-3 py-2 text-xs text-red-300">
          {error}
        </p>
      )}

      {isUploading && (
        <div className="border-b border-white/8 px-3 py-2">
          <div className="flex items-center justify-between">
            <p className="text-[10px] text-[#A1A8B3]">Uploads em andamento</p>
            <button
              type="button"
              onClick={onCancelUploads}
              className="grid h-6 w-6 place-items-center rounded-md text-[#A1A8B3] hover:bg-white/[0.05]"
              aria-label="Cancelar uploads"
            >
              <X size={13} />
            </button>
          </div>
          {Object.entries(uploadProgress).map(([key, item]) => (
            <div key={key} className="mt-2">
              <div className="flex justify-between text-[9px] text-[#7D8694]">
                <span className="truncate">{item.fileName}</span>
                <span>{item.status === "processing" ? "Processando" : `${item.percent}%`}</span>
              </div>
              <div className="mt-1 h-1 overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full bg-[#9B6DFF]"
                  style={{ width: `${item.percent}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="min-h-0 flex-1 overflow-y-auto p-3">
        {loading ? (
          <div className="grid min-h-40 place-items-center text-xs text-[#A1A8B3]">
            Carregando biblioteca...
          </div>
        ) : filtered.length === 0 ? (
          <div className="grid min-h-40 place-items-center text-center">
            <div>
              <FileText size={22} className="mx-auto text-[#7D8694]" />
              <p className="mt-3 text-xs text-[#A1A8B3]">
                {assets.length === 0
                  ? "Nenhum arquivo associado ao projeto."
                  : "Nenhum arquivo corresponde ao filtro."}
              </p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            {filtered.map((asset) => {
              const kind = assetKind(asset);
              const Icon =
                kind === "video"
                  ? Video
                  : kind === "image"
                    ? ImageIcon
                    : kind === "audio"
                      ? AudioLines
                      : FileText;
              return (
                <article
                  key={asset.id}
                  draggable
                  onDragStart={(event) => {
                    event.dataTransfer.setData(
                      "application/x-feranix-asset",
                      asset.id,
                    );
                    event.dataTransfer.effectAllowed = "copy";
                  }}
                  onDoubleClick={() => {
                    const kind = assetKind(asset);
                    const trackId =
                      kind === "image"
                        ? "track-i1"
                        : kind === "video"
                          ? "track-v1"
                          : kind === "audio"
                            ? "track-a1"
                            : null;
                    if (trackId) onAddAsset(asset.id, trackId);
                  }}
                  onContextMenu={(event) => {
                    event.preventDefault();
                    setContextMenu({
                      asset,
                      x: event.clientX,
                      y: event.clientY,
                    });
                  }}
                  className="min-w-0 cursor-grab rounded-xl border border-white/8 bg-[#1B1F26] p-3 active:cursor-grabbing"
                >
                  <div className="grid h-14 place-items-center overflow-hidden rounded-lg bg-[#0F1115] text-[#9B6DFF]">
                    {asset.thumbnailUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={asset.thumbnailUrl}
                        alt=""
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <Icon size={20} />
                    )}
                  </div>
                  <p className="mt-2 truncate text-xs font-medium text-[#D8DCE3]">
                    {asset.name}
                  </p>
                  <p className="mt-1 truncate text-[9px] text-[#7D8694]">
                    {formatDuration(asset.metadata?.durationSeconds)} ·{" "}
                    {formatFileSize(asset.size_bytes)}
                  </p>
                </article>
              );
            })}
          </div>
        )}
      </div>
      {contextMenu && (
        <ContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          items={getContextMenuItems(contextMenu.asset)}
          onClose={() => setContextMenu(null)}
        />
      )}
    </aside>
  );
}
