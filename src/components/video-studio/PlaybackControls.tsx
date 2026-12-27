"use client";

import {
  ChevronLeft,
  ChevronRight,
  Maximize,
  Pause,
  Play,
} from "lucide-react";

type PlaybackControlsProps = {
  disabled: boolean;
  isPlaying: boolean;
  onPlayPause: () => void;
  onStep: (direction: -1 | 1) => void;
  onFullscreen: () => void;
};

export function PlaybackControls({
  disabled,
  isPlaying,
  onPlayPause,
  onStep,
  onFullscreen,
}: PlaybackControlsProps) {
  return (
    <div className="flex items-center justify-center gap-2">
      <button
        type="button"
        disabled={disabled}
        onClick={() => onStep(-1)}
        className="grid h-8 w-8 place-items-center rounded-lg text-[#A1A8B3] hover:bg-white/[0.05] disabled:cursor-not-allowed disabled:opacity-40"
        aria-label="Retroceder um quadro"
      >
        <ChevronLeft size={16} />
      </button>
      <button
        type="button"
        disabled={disabled}
        onClick={onPlayPause}
        className="grid h-9 w-9 place-items-center rounded-lg bg-[#9B6DFF] text-white disabled:cursor-not-allowed disabled:opacity-40"
        aria-label={isPlaying ? "Pausar" : "Reproduzir"}
      >
        {isPlaying ? <Pause size={16} /> : <Play size={16} />}
      </button>
      <button
        type="button"
        disabled={disabled}
        onClick={() => onStep(1)}
        className="grid h-8 w-8 place-items-center rounded-lg text-[#A1A8B3] hover:bg-white/[0.05] disabled:cursor-not-allowed disabled:opacity-40"
        aria-label="Avançar um quadro"
      >
        <ChevronRight size={16} />
      </button>
      <button
        type="button"
        disabled={disabled}
        onClick={onFullscreen}
        className="ml-2 grid h-8 w-8 place-items-center rounded-lg text-[#A1A8B3] hover:bg-white/[0.05] disabled:cursor-not-allowed disabled:opacity-40"
        aria-label="Tela cheia"
      >
        <Maximize size={15} />
      </button>
    </div>
  );
}
