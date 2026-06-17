import { ELEMENTS } from "../data/elements";
import { padColor } from "../lib/colors";
import { FBLOCK_MARKERS, GRID_COLUMNS, gridPosition } from "../lib/layout";
import { keyHint } from "../lib/keymap";
import type { ColorMode, ElementData } from "../lib/types";
import { Pad } from "./Pad";

interface Props {
  active: Set<number>;
  colorMode: ColorMode;
  showKeys: boolean;
  onActivate: (el: ElementData) => void;
  onRelease: (el: ElementData) => void;
  onInspect: (el: ElementData) => void;
}

export function PeriodicTable({
  active,
  colorMode,
  showKeys,
  onActivate,
  onRelease,
  onInspect,
}: Props) {
  return (
    <div className="scroll-x table-board w-full overflow-x-auto rounded-xl p-2 sm:p-3 lg:p-4">
      <div
        className="mx-auto grid w-full min-w-[680px] gap-1 sm:min-w-[760px] lg:min-w-0"
        style={{
          gridTemplateColumns: `repeat(${GRID_COLUMNS}, minmax(0, 1fr))`,
          gridTemplateRows: "repeat(7, auto) 10px repeat(2, auto)",
          maxWidth: "1100px",
        }}
      >
        {FBLOCK_MARKERS.map((m) => (
          <div
            key={m.label}
            style={{ gridColumn: m.col, gridRow: m.row }}
            className="flex aspect-square items-center justify-center rounded-[4px] border border-dashed border-[var(--cream)]/35 bg-[var(--cream)]/10 text-[7px] font-black text-[var(--cream)]/75"
          >
            {m.label}
          </div>
        ))}

        {ELEMENTS.map((el) => {
          const { col, row } = gridPosition(el);
          return (
            <Pad
              key={el.number}
              el={el}
              col={col}
              row={row}
              color={padColor(el.category, el.block, colorMode.by)}
              active={active.has(el.number)}
              keyHint={showKeys ? keyHint(el.number) : undefined}
              onActivate={onActivate}
              onRelease={onRelease}
              onInspect={onInspect}
            />
          );
        })}
      </div>
    </div>
  );
}
