"use client";

import { useState } from "react";
import { Download, X } from "lucide-react";
import type { EditorSettings } from "@/lib/video-studio/editor-types";

type ExportDialogProps = {
  open: boolean;
  settings: EditorSettings;
  onClose: () => void;
};

export function ExportDialog({ open, settings, onClose }: ExportDialogProps) {
  const [fileName, setFileName] = useState("feranix-video");
  const [format, setFormat] = useState<"mp4" | "webm">("mp4");
  const [codec, setCodec] = useState<"h264" | "vp8" | "vp9">("h264");

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4">
      <section className="w-full max-w-lg rounded-2xl border border-white/10 bg-[#181C23] shadow-2xl">
        <header className="flex items-center justify-between border-b border-white/8 px-5 py-4">
          <div>
            <h2 className="text-sm font-semibold">Exportar vídeo</h2>
            <p className="mt-1 text-xs text-[#7D8694]">Configuração preparada para a fase de renderização.</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="grid h-9 w-9 place-items-center rounded-lg text-[#A1A8B3] hover:bg-white/[0.05]"
            aria-label="Fechar"
          >
            <X size={17} />
          </button>
        </header>

        <form
          onSubmit={(event) => event.preventDefault()}
          className="grid gap-4 p-5 sm:grid-cols-2"
        >
          <label className="text-xs text-[#A1A8B3] sm:col-span-2">
            Nome do arquivo
            <input
              value={fileName}
              onChange={(event) => setFileName(event.target.value)}
              className="mt-2 h-10 w-full rounded-lg border border-white/10 bg-[#202631] px-3 text-sm text-white"
            />
          </label>
          <label className="text-xs text-[#A1A8B3]">
            Resolução
            <input
              value={`${settings.width} × ${settings.height}`}
              readOnly
              className="mt-2 h-10 w-full rounded-lg border border-white/10 bg-[#111419] px-3 text-sm text-[#7D8694]"
            />
          </label>
          <label className="text-xs text-[#A1A8B3]">
            Proporção
            <input
              value={settings.aspectRatio}
              readOnly
              className="mt-2 h-10 w-full rounded-lg border border-white/10 bg-[#111419] px-3 text-sm text-[#7D8694]"
            />
          </label>
          <label className="text-xs text-[#A1A8B3]">
            FPS
            <input
              value={settings.fps}
              readOnly
              className="mt-2 h-10 w-full rounded-lg border border-white/10 bg-[#111419] px-3 text-sm text-[#7D8694]"
            />
          </label>
          <label className="text-xs text-[#A1A8B3]">
            Formato
            <select
              value={format}
              onChange={(event) => setFormat(event.target.value as "mp4" | "webm")}
              className="mt-2 h-10 w-full rounded-lg border border-white/10 bg-[#202631] px-3 text-sm text-white"
            >
              <option value="mp4">MP4</option>
              <option value="webm">WebM</option>
            </select>
          </label>
          <label className="text-xs text-[#A1A8B3] sm:col-span-2">
            Codec
            <select
              value={codec}
              onChange={(event) =>
                setCodec(event.target.value as "h264" | "vp8" | "vp9")
              }
              className="mt-2 h-10 w-full rounded-lg border border-white/10 bg-[#202631] px-3 text-sm text-white"
            >
              <option value="h264">H.264</option>
              <option value="vp8">VP8</option>
              <option value="vp9">VP9</option>
            </select>
          </label>
          <div className="rounded-xl border border-yellow-400/20 bg-yellow-400/10 px-3 py-3 text-xs leading-5 text-[#F8C15B] sm:col-span-2">
            A renderização no navegador será habilitada na Fase 6. Esta janela não inicia exportação.
          </div>
          <footer className="flex justify-end gap-2 sm:col-span-2">
            <button
              type="button"
              onClick={onClose}
              className="h-10 rounded-lg border border-white/10 px-4 text-xs text-[#C9CDD5]"
            >
              Cancelar
            </button>
            <button
              type="button"
              disabled
              className="flex h-10 items-center gap-2 rounded-lg bg-[#9B6DFF] px-4 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Download size={14} /> Exportar
            </button>
          </footer>
        </form>
      </section>
    </div>
  );
}
