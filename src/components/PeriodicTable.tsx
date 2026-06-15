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
    <div className="scroll-x w-full overflow-x-auto pb-2">
      <div
        className="mx-auto grid min-w-[640px] gap-[3px] sm:min-w-[820px]"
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
            className="flex aspect-square items-center justify-center rounded-[6px] border border-dashed border-white/10 text-[7px] text-white/35"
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
