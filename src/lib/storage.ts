/** Tiny typed wrapper around localStorage for persisting kit + pattern + params. */
const KEY = "atomic-boombox:v1";

export interface PersistShape {
  kit: number[];
  steps: number[][]; // velocity per [track][step], 0 = off
  bpm: number;
  swing?: number;
}

export function loadState(): PersistShape | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    return JSON.parse(raw) as PersistShape;
  } catch {
    return null;
  }
}

export function saveState(state: PersistShape): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* storage might be unavailable (private mode); fail silently */
  }
}

export function downloadJSON(filename: string, data: unknown): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
