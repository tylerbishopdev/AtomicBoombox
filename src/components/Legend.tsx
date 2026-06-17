import {
  BLOCK_COLORS,
  BLOCK_LABELS,
  CATEGORY_COLORS,
  CATEGORY_LABELS,
} from "../lib/colors";
import type { ColorMode } from "../lib/types";

export function Legend({ colorMode }: { colorMode: ColorMode }) {
  const entries =
    colorMode.by === "block"
      ? (Object.keys(BLOCK_COLORS) as (keyof typeof BLOCK_COLORS)[]).map((k) => ({
        color: BLOCK_COLORS[k],
        label: BLOCK_LABELS[k],
      }))
      : (Object.keys(CATEGORY_COLORS) as (keyof typeof CATEGORY_COLORS)[]).map((k) => ({
        color: CATEGORY_COLORS[k],
        label: CATEGORY_LABELS[k],
      }));

  return (
    <div className="flex flex-wrap gap-x-3 gap-y-1 text-[10px] text-[var(--brown)] font-bold">
      {entries.map((e) => (
        <span key={e.label} className="inline-flex items-center gap-1">
          <span
            className="inline-block h-2.5 w-2.5 rounded-sm"
            style={{ background: e.color }}
          />
          {e.label}
        </span>
      ))}
    </div>
  );
}
