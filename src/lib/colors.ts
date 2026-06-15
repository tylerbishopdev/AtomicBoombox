import type { Block, Category } from "./types";

export const CATEGORY_COLORS: Record<Category, string> = {
  "alkali-metal": "#ff6b6b",
  "alkaline-earth-metal": "#ffa94d",
  "transition-metal": "#ffd43b",
  "post-transition-metal": "#69db7c",
  metalloid: "#38d9a9",
  nonmetal: "#4dabf7",
  halogen: "#3bc9db",
  "noble-gas": "#b197fc",
  lanthanide: "#f783ac",
  actinide: "#e599f7",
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
  s: "#ff6b6b",
  p: "#4dabf7",
  d: "#ffd43b",
  f: "#f783ac",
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
