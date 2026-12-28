/**
 * How wide each letter of the handwriting is (Reenie Beanie, `--font-pen`), in
 * hundredths of its size: enough to set lines of it without a browser. A word's
 * as wide as its letters are together.
 */

const WIDTHS: Record<string, number> = {
  "0": 36, "1": 29, "2": 37, "3": 37, "4": 40, "5": 35, "6": 30, "7": 39, "8": 42, "9": 40,
  "!": 23, '"': 23, "#": 64, $: 37, "%": 63, "&": 33, "'": 18, "(": 24, ")": 29, "*": 34, "+": 32, ",": 18, "-": 26, ".": 14, "/": 31, ":": 20, ";": 20, "?": 39, "@": 53,
  A: 41, B: 57, C: 52, D: 45, E: 37, F: 34, G: 47, H: 38, I: 52, J: 37, K: 47, L: 38, M: 51, N: 47, O: 40, P: 36, Q: 49, R: 51, S: 46, T: 43, U: 40, V: 33, W: 56, X: 41, Y: 31, Z: 56,
  a: 49, b: 33, c: 37, d: 36, e: 35, f: 39, g: 33, h: 38, i: 16, j: 16, k: 40, l: 21, m: 52, n: 35, o: 28, p: 38, q: 30, r: 32, s: 31, t: 32, u: 37, v: 28, w: 39, x: 37, y: 28, z: 41,
  "–": 35, "—": 45, "’": 15, "‘": 15, "“": 24, "”": 21, "…": 42, é: 35, "·": 33,
};

/** between words: what the font has, and how much less of it there is
 *  (`word-spacing` in `hand.css`) */
export const SPACE = 0.41 - 0.1;
/** how far down its line (one its own size tall) it's written, and how tall an
 *  `x` is */
export const BASELINE = 0.835 / 1.135;
export const X_HEIGHT = 0.42;

/** how wide some writing is, for one of size 1 */
export const written = (text: string) => [...text].reduce((sum, letter) => sum + (letter === " " ? SPACE : (WIDTHS[letter] ?? 38) / 100), 0);
