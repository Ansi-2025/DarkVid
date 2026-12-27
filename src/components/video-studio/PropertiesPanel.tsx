"use client";

import { SlidersHorizontal } from "lucide-react";
import type { TimelineClip } from "@/lib/video-studio/editor-types";
import { framesToSeconds } from "@/lib/video-studio/timeline-utils";

type PropertiesPanelProps = {
  selectedClip: TimelineClip | null;
  fps: number;
  onUpdateClip: (patch: Partial<TimelineClip>) => void;
};

export function PropertiesPanel({
  selectedClip,
  fps,
  onUpdateClip,
}: PropertiesPanelProps) {
  function numberValue(value: string) {
    const number = Number(value);
    return Number.isFinite(number) ? number : 0;
  }

  return (
    <aside className="min-h-0 overflow-y-auto border-l border-white/8 bg-[#15181E]">
      <div className="border-b border-white/8 px-4 py-3">
        <div className="flex items-center gap-2">
          <SlidersHorizontal size={15} className="text-[#9B6DFF]" />
          <h2 className="text-sm font-semibold">Propriedades</h2>
        </div>
      </div>

      {!selectedClip ? (
        <div className="grid min-h-64 place-items-center px-5 text-center">
          <div>
            <SlidersHorizontal size={22} className="mx-auto text-[#5F6875]" />
            <p className="mt-3 text-xs leading-5 text-[#7D8694]">
              Selecione um elemento na timeline para editar suas propriedades.
            </p>
          </div>
        </div>
      ) : (
        <div className="space-y-4 p-4">
          <label className="block text-xs text-[#A1A8B3]">
            Nome
            <input
              value={selectedClip.name}
              onChange={(event) => onUpdateClip({ name: event.target.value })}
              className="mt-2 h-9 w-full rounded-lg border border-white/10 bg-[#202631] px-3 text-sm text-white"
            />
          </label>

          <div className="grid grid-cols-2 gap-2">
            <label className="text-xs text-[#A1A8B3]">
              Início (frames)
              <input
                type="number"
                min={0}
                value={selectedClip.startFrame}
                onChange={(event) =>
                  onUpdateClip({ startFrame: numberValue(event.target.value) })
                }
                className="mt-2 h-9 w-full rounded-lg border border-white/10 bg-[#202631] px-3 text-sm text-white"
              />
            </label>
            <label className="text-xs text-[#A1A8B3]">
              Duração (frames)
              <input
                type="number"
                min={1}
                value={selectedClip.durationInFrames}
                onChange={(event) =>
                  onUpdateClip({
                    durationInFrames: Math.max(
                      1,
                      numberValue(event.target.value),
                    ),
                  })
                }
                className="mt-2 h-9 w-full rounded-lg border border-white/10 bg-[#202631] px-3 text-sm text-white"
              />
            </label>
          </div>

          <p className="text-[10px] text-[#6F7783]">
            {framesToSeconds(selectedClip.startFrame, fps).toFixed(2)} s ·{" "}
            {framesToSeconds(selectedClip.durationInFrames, fps).toFixed(2)} s
          </p>

          <label className="block text-xs text-[#A1A8B3]">
            Escala
            <input
              type="range"
              min={0.1}
              max={3}
              step={0.05}
              value={selectedClip.scale}
              onChange={(event) =>
                onUpdateClip({ scale: numberValue(event.target.value) })
              }
              className="mt-2 w-full accent-[#9B6DFF]"
            />
          </label>

          <label className="block text-xs text-[#A1A8B3]">
            Rotação
            <input
              type="range"
              min={-180}
              max={180}
              step={1}
              value={selectedClip.rotation}
              onChange={(event) =>
                onUpdateClip({ rotation: numberValue(event.target.value) })
              }
              className="mt-2 w-full accent-[#9B6DFF]"
            />
          </label>

          <label className="block text-xs text-[#A1A8B3]">
            Opacidade
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={selectedClip.opacity}
              onChange={(event) =>
                onUpdateClip({ opacity: numberValue(event.target.value) })
              }
              className="mt-2 w-full accent-[#9B6DFF]"
            />
          </label>

          <label className="block text-xs text-[#A1A8B3]">
            Volume
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={selectedClip.volume}
              onChange={(event) =>
                onUpdateClip({ volume: numberValue(event.target.value) })
              }
              className="mt-2 w-full accent-[#9B6DFF]"
            />
          </label>

          <label className="block text-xs text-[#A1A8B3]">
            Velocidade
            <input
              type="range"
              min={0.25}
              max={4}
              step={0.25}
              value={selectedClip.speed}
              onChange={(event) =>
                onUpdateClip({ speed: numberValue(event.target.value) })
              }
              className="mt-2 w-full accent-[#9B6DFF]"
            />
          </label>
        </div>
      )}
    </aside>
  );
}
