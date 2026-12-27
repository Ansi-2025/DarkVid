"use client";

import { useEffect } from "react";
import { createPortal } from "react-dom";

export type ContextMenuItem = {
  label: string;
  shortcut?: string;
  disabled?: boolean;
  danger?: boolean;
  onClick: () => void;
};

type ContextMenuProps = {
  x: number;
  y: number;
  items: ContextMenuItem[];
  onClose: () => void;
};

export function ContextMenu({
  x,
  y,
  items,
  onClose,
}: ContextMenuProps) {
  useEffect(() => {
    function closeOnOutside(event: MouseEvent) {
      const target = event.target;
      if (target instanceof Element && target.closest("[data-context-menu]")) {
        return;
      }
      onClose();
    }

    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }

    window.addEventListener("mousedown", closeOnOutside);
    window.addEventListener("keydown", closeOnEscape);
    return () => {
      window.removeEventListener("mousedown", closeOnOutside);
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [onClose]);

  const left = Math.max(8, Math.min(x, window.innerWidth - 230));
  const top = Math.max(8, Math.min(y, window.innerHeight - 220));

  return createPortal(
    <div
      data-context-menu
      className="fixed z-[100] min-w-52 rounded-xl border border-white/10 bg-[#1B1F26] p-1.5 shadow-2xl"
      style={{ left, top }}
    >
      {items.map((item) => (
        <button
          key={`${item.label}-${item.shortcut ?? ""}`}
          type="button"
          disabled={item.disabled}
          onClick={() => {
            item.onClick();
            onClose();
          }}
          className={`flex h-9 w-full items-center justify-between rounded-lg px-3 text-left text-xs ${
            item.danger
              ? "text-red-300 hover:bg-red-500/10"
              : "text-[#D8DCE3] hover:bg-white/[0.06]"
          } disabled:cursor-not-allowed disabled:opacity-40`}
        >
          <span>{item.label}</span>
          {item.shortcut && (
            <span className="ml-4 text-[10px] text-[#7D8694]">
              {item.shortcut}
            </span>
          )}
        </button>
      ))}
    </div>,
    document.body,
  );
}
