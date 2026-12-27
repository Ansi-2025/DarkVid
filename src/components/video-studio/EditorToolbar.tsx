"use client";

import {
  Download,
  Eye,
  Redo2,
  Save,
  Undo2,
  X,
} from "lucide-react";

type EditorToolbarProps = {
  projectName: string;
  saveStatus: string;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onSave: () => void;
  onExport: () => void;
  onExit: () => void;
};

export function EditorToolbar({
  projectName,
  saveStatus,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onSave,
  onExport,
  onExit,
}: EditorToolbarProps) {
  return (
    <header className="flex h-16 shrink-0 items-center gap-3 border-b border-white/8 bg-[#111318] px-4">
      <div className="flex min-w-0 items-center gap-3">
        <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-[#9B6DFF] to-[#398BFF] text-sm font-bold">
          F
        </div>
        <div className="min-w-0">
          <p className="truncate text-xs font-semibold tracking-[0.14em] text-[#B59AFF]">
            FERANIX VIDEO STUDIO
          </p>
          <p className="truncate text-sm font-medium text-[#F3F4F6]">{projectName}</p>
        </div>
      </div>

      <div className="ml-auto flex items-center gap-2">
        <span className="hidden text-xs text-[#7D8694] sm:inline">{saveStatus}</span>
        <button
          type="button"
          disabled
          title="Visualização avançada será habilitada com o Remotion Player"
          className="hidden h-9 items-center gap-2 rounded-lg border border-white/8 px-3 text-xs text-[#6F7783] disabled:cursor-not-allowed sm:flex"
        >
          <Eye size={15} /> Visualizar
        </button>
        <button
          type="button"
          disabled={!canUndo}
          onClick={onUndo}
          className="grid h-9 w-9 place-items-center rounded-lg border border-white/8 text-[#A1A8B3] disabled:cursor-not-allowed disabled:text-[#6F7783]"
          aria-label="Desfazer"
        >
          <Undo2 size={16} />
        </button>
        <button
          type="button"
          disabled={!canRedo}
          onClick={onRedo}
          className="grid h-9 w-9 place-items-center rounded-lg border border-white/8 text-[#A1A8B3] disabled:cursor-not-allowed disabled:text-[#6F7783]"
          aria-label="Refazer"
        >
          <Redo2 size={16} />
        </button>
        <button
          type="button"
          onClick={onSave}
          className="hidden h-9 items-center gap-2 rounded-lg border border-white/8 px-3 text-xs text-[#C9CDD5] hover:bg-white/[0.05] sm:flex"
        >
          <Save size={15} /> Salvar
        </button>
        <button
          type="button"
          onClick={onExport}
          className="flex h-9 items-center gap-2 rounded-lg bg-[#9B6DFF] px-3 text-xs font-semibold text-white hover:bg-[#A87DFF]"
        >
          <Download size={15} /> Exportar
        </button>
        <button
          type="button"
          onClick={onExit}
          className="grid h-9 w-9 place-items-center rounded-lg border border-white/8 text-[#A1A8B3] hover:bg-white/[0.05]"
          aria-label="Sair do editor"
        >
          <X size={17} />
        </button>
      </div>
    </header>
  );
}
