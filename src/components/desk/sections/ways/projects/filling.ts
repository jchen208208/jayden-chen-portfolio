/** Development only: a project's name in letters as big as there's room for, and
 *  what they fill up with. */

/** the space between two words, and from one line to the next, ems */
const SPACE = 0.3;
const LINE = 0.96;

/** `at`: where each word goes, and `w` by `h` what they take up between them, ems */
export type Layout = { size: number; w: number; h: number; at: { x: number; y: number }[] };

/** every way of putting `words` on lines. (An arrow stays with what it points at) */
function linesOf(words: string[]): number[][][] {
  const split = (from: number): number[][][] => {
    if (from === words.length) return [[]];
    return words.flatMap((word, to) => {
      if (to < from || !/[a-z0-9]/i.test(word)) return [];
      const line = Array.from({ length: to - from + 1 }, (_, i) => from + i);
      return split(to + 1).map((rest) => [line, ...rest]);
    });
  };
  return split(0);
}

/** the words of it in the middle of `w` by `h` px, over whatever lines let them be
 *  biggest. `wide`: how wide each is, ems */
export function layOut(words: string[], wide: number[], w: number, h: number): Layout {
  const widthOf = (line: number[]) => line.reduce((sum, i) => sum + wide[i], (line.length - 1) * SPACE);
  const ways = linesOf(words).map((lines) => {
    const across = Math.max(...lines.map(widthOf));
    return { lines, across, size: Math.min(w / across, h / (lines.length * LINE)) };
  });
  const { lines, across, size } = ways.reduce((best, one) => (one.size > best.size ? one : best));
  const at = lines.flatMap((line, row) => {
    let x = (across - widthOf(line)) / 2;
    return line.map((i) => {
      const here = { x, y: row * LINE };
      x += wide[i] + SPACE;
      return here;
    });
  });
  return { size, w: across, h: lines.length * LINE, at };
}

/** the steps its surface is in: along, and up, px */
const [ALONG, UP] = [12, 6];

/** everything under the surface, as a CSS `clip-path` for something `w` by `h` px:
 *  it's `level` px down, and has rolled along as far as `gone` */
export function under(level: number, gone: number, w: number, h: number) {
  const points = [`0 ${h}px`];
  for (let x = 0; x < w; x += ALONG) {
    const swell = Math.sin(x / 46 + gone * 9) * 1.3 + Math.sin(x / 19 - gone * 14) * 0.7;
    const y = level + Math.round(swell) * UP;
    points.push(`${x}px ${y}px`, `${x + ALONG}px ${y}px`);
  }
  points.push(`${Math.ceil(w / ALONG) * ALONG}px ${h}px`);
  return `polygon(${points.join(",")})`;
}
