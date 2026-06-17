import type { Block, Category } from "./types";

export const CATEGORY_COLORS: Record<Category, string> = {
  "alkali-metal": "#e85d5d",
  "alkaline-earth-metal": "#f59e3d",
  "transition-metal": "#f4c430",
  "post-transition-metal": "#5cb85c",
  metalloid: "#3aa88a",
  nonmetal: "#4a9fd9",
  halogen: "#2aa8b8",
  "noble-gas": "#8f6ee0",
  lanthanide: "#e06a9e",
  actinide: "#c56ee0",
  unknown: "#6b7280",
};

export const CATEGORY_LABELS: Record<Category, string> = {
  "alkali-metal": "Alkali metal",
  "alkaline-earth-metal": "Alkaline earth",
  "transition-metal": "Transition metal",
  "post-transition-metal": "Post-transition",
  metalloid: "Metalloid",
  nonmetal: "Reactive nonmetal",
  halogen: "Halogen",
  "noble-gas": "Noble gas",
  lanthanide: "Lanthanide",
  actinide: "Actinide",
  unknown: "Unknown / predicted",
};

export const BLOCK_COLORS: Record<Block, string> = {
  s: "#e85d5d",
  p: "#4a9fd9",
  d: "#f4c430",
  f: "#e06a9e",
};

export const BLOCK_LABELS: Record<Block, string> = {
  s: "s-block",
  p: "p-block",
  d: "d-block",
  f: "f-block",
};

export function padColor(
  category: Category,
  block: Block,
  by: "category" | "block",
): string {
  return by === "block" ? BLOCK_COLORS[block] : CATEGORY_COLORS[category];
}
