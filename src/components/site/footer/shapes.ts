/**
 * What the pictures at the end of the page are drawn out of, on the desk's own
 * grid (`desk/pixel/grid`) and in its colours. Imports nothing a plain script
 * can't load, so one can draw them out for a look.
 */
import { Grid } from "@/components/desk/pixel/grid";
import { DESK_FILL } from "@/components/desk/pixel/palette";

export type Rows = readonly string[];

/** every letter as a colour: the desk's, and a few more */
export const INK: Record<string, string> = {
  ...DESK_FILL,
  /** where a flame's nearly out */
  r: "var(--glow-burnt, #b45309)",
  /** the dark itself, over whatever's behind it, and the ghost's white */
  u: "#000",
  W: "#fff",
  /** what's lit a long way off */
  q: "color-mix(in srgb, var(--glow-deep, #c18a2e) 58%, #000)",
};

/** a bar that goes up a step every `run` pixels (down, if it's under 0), from
 *  its lower left corner: `ink` gives each pixel's letter by how far along it
 *  is and how far down across it */
export function slanted(g: Grid, x: number, y: number, long: number, thick: number, run: number, ink: (along: number, across: number) => string | undefined) {
  for (let i = 0; i < long; i++)
    for (let j = 0; j < thick; j++) {
      const l = ink(i, j);
      if (l) g.set(x + i, y - Math.trunc(i / run) - thick + 1 + j, l);
    }
  return g;
}

/** the same bar the other way round: what was at its left end is at its right */
export const mirrored = (rows: Rows): Rows => rows.map((r) => [...r].reverse().join(""));

/** a shape's edges that face (`cx`, `cy`) lit by what's there, less the further
 *  they are: `reach`, how far each shade gets; `where`, if it only gets to some
 *  of the picture */
export function firelit(rows: Rows, cx: number, cy: number, reach: readonly (readonly [string, number])[], edges = "ab", where: (x: number, y: number) => boolean = () => true): Rows {
  const at = (x: number, y: number) => rows[y]?.[x] ?? ".";
  const open = (x: number, y: number) => ".k".includes(at(x, y));
  return rows.map((row, y) =>
    [...row]
      .map((l, x) => {
        if (!edges.includes(l) || !where(x, y)) return l;
        const [dx, dy] = [cx - x, cy - y];
        const faces = (dx > 0 && open(x + 1, y)) || (dx < 0 && open(x - 1, y)) || (dy < 0 && open(x, y - 1));
        if (!faces) return l;
        const far = Math.hypot(dx, dy);
        return reach.find(([, to]) => far < to)?.[0] ?? l;
      })
      .join(""),
  );
}

export { Grid };
