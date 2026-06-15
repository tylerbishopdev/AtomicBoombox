/**
 * Maps a playable subset of the QWERTY keyboard to the first 36 elements
 * (H → Kr), so the instrument is performable without a mouse. Octave/transpose
 * controls change the audible pitch, not this mapping, so the hints stay put.
 */
const KEY_ORDER = [
  "1", "2", "3", "4", "5", "6", "7", "8", "9", "0",
  "q", "w", "e", "r", "t", "y", "u", "i", "o", "p",
  "a", "s", "d", "f", "g", "h", "j", "k", "l", ";",
  "z", "x", "c", "v", "b", "n",
];

/** atomic number -> key label */
export const ELEMENT_TO_KEY: Record<number, string> = {};
/** lowercase key -> atomic number */
export const KEY_TO_ELEMENT: Record<string, number> = {};

KEY_ORDER.forEach((key, i) => {
  const atomicNumber = i + 1;
  ELEMENT_TO_KEY[atomicNumber] = key;
  KEY_TO_ELEMENT[key] = atomicNumber;
});

export function keyHint(atomicNumber: number): string | undefined {
  const k = ELEMENT_TO_KEY[atomicNumber];
  return k ? k.toUpperCase() : undefined;
}
