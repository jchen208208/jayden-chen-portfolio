/**
 * The letters the footer's closing line is built from (`MosaicLine`), drawn
 * a block at a time: `X` is a block, a row to a line. Capitals only, all 7
 * blocks tall, so any line can be set in them.
 */
const DRAWN: Record<string, string> = {
  A: "·XXX·/X···X/X···X/XXXXX/X···X/X···X/X···X",
  B: "XXXX·/X···X/X···X/XXXX·/X···X/X···X/XXXX·",
  C: "·XXXX/X····/X····/X····/X····/X····/·XXXX",
  D: "XXXX·/X···X/X···X/X···X/X···X/X···X/XXXX·",
  E: "XXXX/X···/X···/XXX·/X···/X···/XXXX",
  F: "XXXX/X···/X···/XXX·/X···/X···/X···",
  G: "·XXXX/X····/X····/X·XXX/X···X/X···X/·XXXX",
  H: "X···X/X···X/X···X/XXXXX/X···X/X···X/X···X",
  I: "XXX/·X·/·X·/·X·/·X·/·X·/XXX",
  J: "··XXX/···X·/···X·/···X·/X··X·/X··X·/·XX··",
  K: "X···X/X··X·/X·X··/XX···/X·X··/X··X·/X···X",
  L: "X···/X···/X···/X···/X···/X···/XXXX",
  M: "X···X/XX·XX/X·X·X/X·X·X/X···X/X···X/X···X",
  N: "X···X/XX··X/XX··X/X·X·X/X··XX/X··XX/X···X",
  O: "·XXX·/X···X/X···X/X···X/X···X/X···X/·XXX·",
  P: "XXXX·/X···X/X···X/XXXX·/X····/X····/X····",
  Q: "·XXX·/X···X/X···X/X···X/X·X·X/X··X·/·XX·X",
  R: "XXXX·/X···X/X···X/XXXX·/X·X··/X··X·/X···X",
  S: "·XXXX/X····/X····/·XXX·/····X/····X/XXXX·",
  T: "XXXXX/··X··/··X··/··X··/··X··/··X··/··X··",
  U: "X···X/X···X/X···X/X···X/X···X/X···X/·XXX·",
  V: "X···X/X···X/X···X/X···X/·X·X·/·X·X·/··X··",
  W: "X···X/X···X/X···X/X·X·X/X·X·X/XX·XX/X···X",
  X: "X···X/X···X/·X·X·/··X··/·X·X·/X···X/X···X",
  Y: "X···X/X···X/·X·X·/··X··/··X··/··X··/··X··",
  Z: "XXXXX/····X/···X·/··X··/·X···/X····/XXXXX",
  "!": "X/X/X/X/X/·/X",
  "?": "XXXX·/····X/····X/·XXX·/·X···/·····/·X···",
  "'": "X/X/·/·/·/·/·",
};

/** how many blocks tall a letter is */
export const ROWS = 7;

/** a letter's blocks, row by row, or null for one that isn't drawn (a space) */
export function glyph(letter: string): boolean[][] | null {
  const drawn = DRAWN[letter.toUpperCase()];
  return drawn ? drawn.split("/").map((row) => [...row].map((b) => b === "X")) : null;
}
