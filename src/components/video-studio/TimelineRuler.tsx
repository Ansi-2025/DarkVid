"use client";

type TimelineRulerProps = {
  durationInFrames: number;
  fps: number;
  zoom: number;
  playheadFrame: number;
  onSeekFrame: (frame: number) => void;
};

export function TimelineRuler({
  durationInFrames,
  fps,
  zoom,
  playheadFrame,
  onSeekFrame,
}: TimelineRulerProps) {
  const ticks = Array.from(
    { length: Math.floor(durationInFrames / fps) + 1 },
    (_, index) => index,
  );

  function handleSeek(event: React.MouseEvent<HTMLDivElement>) {
    const bounds = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - bounds.left;
    onSeekFrame(Math.min(Math.max(Math.round(x / zoom), 0), durationInFrames));
  }

  return (
    <div
      className="relative h-9 cursor-pointer border-b border-white/8"
      style={{ width: durationInFrames * zoom }}
      onClick={handleSeek}
    >
      {ticks.map((second) => (
        <div
          key={second}
          className="absolute top-0 h-full border-l border-white/10"
          style={{ left: second * fps * zoom }}
        >
          <span className="absolute left-1 top-1 text-[9px] text-[#6F7783]">
            {second}s
          </span>
        </div>
      ))}
      <div
        className="absolute top-0 h-full w-px bg-[#A88AFD]"
        style={{ left: playheadFrame * zoom }}
      >
        <span className="absolute -left-1.5 top-0 h-3 w-3 rotate-45 bg-[#A88AFD]" />
      </div>
    </div>
  );
}
