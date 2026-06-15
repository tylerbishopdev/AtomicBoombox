export type Category =
  | "alkali-metal"
  | "alkaline-earth-metal"
  | "transition-metal"
  | "post-transition-metal"
  | "metalloid"
  | "nonmetal"
  | "halogen"
  | "noble-gas"
  | "lanthanide"
  | "actinide"
  | "unknown";

export type Block = "s" | "p" | "d" | "f";

/** [wavelength in nanometres, relative intensity 0..1] */
export type SpectralLine = [number, number];

export interface ElementData {
  number: number;
  symbol: string;
  name: string;
  /** IUPAC group 1..18 (lanthanides/actinides use 3 as a placeholder). */
  group: number;
  period: number;
  category: Category;
  block: Block;
  mass: number;
  /** False for elements with no observed emission spectrum (85, 87, 100–118). */
  hasTone: boolean;
  /** Optional official Atom Tones audio file. Empty by default; synth is used. */
  audioUrl?: string;
  /** Curated real emission lines for well-known elements; others derive a
   *  deterministic pseudo-spectrum from atomic number at runtime. */
  lines?: SpectralLine[];
}

/** A partial used by the additive synth: an audible frequency + amplitude. */
export interface Partial {
  freq: number;
  amp: number;
}

export type AudioSource = "files" | "synth" | "auto";

export interface SynthParams {
  attack: number;
  decay: number;
  sustain: number;
  release: number;
}

export interface ColorMode {
  by: "category" | "block";
}
