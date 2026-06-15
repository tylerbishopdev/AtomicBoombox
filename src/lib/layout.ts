import type { ElementData } from "./types";

/**
 * Grid placement for the periodic-table pad surface.
 *
 * The main table is 18 columns wide and 7 rows tall. The f-block
 * (lanthanides 57–71 and actinides 89–103) is rendered in two rows offset
 * below the main body, leaving row 8 as a visual gap.
 */
export const GRID_COLUMNS = 18;
export const LANTHANIDE_ROW = 9;
export const ACTINIDE_ROW = 10;

export interface GridPos {
  col: number;
  row: number;
}

export function gridPosition(el: ElementData): GridPos {
  if (el.category === "lanthanide") {
    // 57 → col 4 … 71 → col 18
    return { col: el.number - 57 + 4, row: LANTHANIDE_ROW };
  }
  if (el.category === "actinide") {
    // 89 → col 4 … 103 → col 18
    return { col: el.number - 89 + 4, row: ACTINIDE_ROW };
  }
  return { col: el.group, row: el.period };
}

/** The faint "57–71 / 89–103" markers shown in group 3 of periods 6 and 7. */
export const FBLOCK_MARKERS: { col: number; row: number; label: string }[] = [
  { col: 3, row: 6, label: "57–71" },
  { col: 3, row: 7, label: "89–103" },
];
