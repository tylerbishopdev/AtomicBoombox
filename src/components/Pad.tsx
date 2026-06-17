import { useRef } from "react";
import type { ElementData } from "../lib/types";

interface PadProps {
  el: ElementData;
  color: string;
  active: boolean;
  keyHint?: string;
  col: number;
  row: number;
  onActivate: (el: ElementData) => void;
  onRelease: (el: ElementData) => void;
  onInspect: (el: ElementData) => void;
}

function rgba(hex: string, a: number): string {
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return `rgba(${r},${g},${b},${a})`;
}

export function Pad({
  el,
  color,
  active,
  keyHint,
  col,
  row,
  onActivate,
  onRelease,
  onInspect,
}: PadProps) {
  const longPress = useRef<number | null>(null);
  const playable = el.hasTone;

  const startLongPress = () => {
    longPress.current = window.setTimeout(() => onInspect(el), 480);
  };
  const clearLongPress = () => {
    if (longPress.current !== null) {
      window.clearTimeout(longPress.current);
      longPress.current = null;
    }
  };

  return (
    <button
      type="button"
      aria-label={`${el.name}, atomic number ${el.number}, ${playable ? "playable tone" : "no spectrum, silent"
        }`}
      aria-disabled={!playable}
      title={`${el.name} — ${el.number}`}
      style={{
        gridColumn: col,
        gridRow: row,
        borderColor: playable ? "var(--dark-navy)" : "rgba(245,237,224,0.25)",
        background: playable
          ? `linear-gradient(145deg, ${rgba(color, active ? 0.98 : 0.88)} 0%, ${rgba(color, active ? 0.78 : 0.68)} 100%)`
          : "rgba(237,228,215,0.18)",
        color: playable ? "var(--dark-navy)" : "rgba(245,237,224,0.45)",
      }}
      className={[
        "pad-surface relative grid aspect-square min-h-0 grid-rows-[0.5rem_1fr_auto] items-stretch",
        "rounded-[4px] border-2 px-0.5 py-0.5 text-left leading-none transition-all duration-75 sm:px-1",
        playable ? "retro-pad cursor-pointer" : "cursor-help opacity-60",
        active ? "active animate-strike z-10" : "",
      ].join(" ")}
      onPointerDown={(e) => {
        e.preventDefault();
        try {
          (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
        } catch {
          /* no active pointer (e.g. synthetic events) */
        }
        if (playable) onActivate(el);
        startLongPress();
      }}
      onPointerUp={() => {
        clearLongPress();
        if (playable) onRelease(el);
      }}
      onPointerLeave={() => {
        clearLongPress();
        if (playable) onRelease(el);
      }}
      onPointerCancel={() => {
        clearLongPress();
        if (playable) onRelease(el);
      }}
      onMouseEnter={() => onInspect(el)}
      onContextMenu={(e) => {
        e.preventDefault();
        onInspect(el);
      }}
    >
      <div className="flex min-w-0 items-start justify-between leading-none">
        <span className="text-[6px] font-bold opacity-80 sm:text-[7px]">{el.number}</span>
        {keyHint && (
          <span className="rounded bg-[var(--cream)]/85 px-[2px] text-[5px] font-black tracking-wide text-[var(--dark-navy)] sm:text-[6px]">
            {keyHint}
          </span>
        )}
      </div>
      <div className="flex min-w-0 items-center justify-center overflow-hidden text-center text-[11px] font-black leading-none sm:text-[12px] lg:text-[13px] xl:text-[14px]">
        {el.symbol}
      </div>
      <div className="hidden truncate text-center text-[5px] font-bold uppercase leading-none tracking-normal opacity-75 sm:block xl:text-[5.5px]">
        {el.name}
      </div>
    </button>
  );
}
