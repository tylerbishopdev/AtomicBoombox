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
      aria-label={`${el.name}, atomic number ${el.number}, ${
        playable ? "playable tone" : "no spectrum, silent"
      }`}
      aria-disabled={!playable}
      title={`${el.name} — ${el.number}`}
      style={{
        gridColumn: col,
        gridRow: row,
        borderColor: playable ? rgba(color, active ? 1 : 0.55) : "rgba(120,120,140,0.25)",
        background: playable
          ? `linear-gradient(160deg, ${rgba(color, active ? 0.55 : 0.16)}, ${rgba(color, active ? 0.3 : 0.05)})`
          : "rgba(30,30,40,0.35)",
        boxShadow: active ? `0 0 14px 2px ${rgba(color, 0.6)}` : "none",
        color: playable ? "#fff" : "rgba(180,180,195,0.5)",
      }}
      className={[
        "pad-surface relative flex aspect-square min-h-0 flex-col items-stretch justify-between",
        "rounded-[6px] border px-1 py-0.5 text-left transition-transform duration-75",
        playable ? "cursor-pointer hover:brightness-110" : "cursor-help",
        active ? "animate-strike z-10" : "",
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
      <div className="flex items-start justify-between leading-none">
        <span className="text-[8px] font-medium opacity-70">{el.number}</span>
        {keyHint && (
          <span className="rounded bg-black/40 px-[3px] text-[7px] font-bold tracking-wide opacity-80">
            {keyHint}
          </span>
        )}
      </div>
      <div className="text-center text-[15px] font-bold leading-none sm:text-[17px]">{el.symbol}</div>
      <div className="truncate text-center text-[6.5px] uppercase tracking-wide opacity-65">
        {el.name}
      </div>
    </button>
  );
}
