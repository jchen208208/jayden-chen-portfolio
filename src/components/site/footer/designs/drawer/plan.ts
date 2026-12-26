/**
 * How the type drawer is divided up, in art pixels. Every compartment is
 * written down by hand, since the unevenness is the point; whatever's between
 * them is wood. Imports nothing, so Node can load it to draw it out.
 */

/** screen px per art pixel: the souvenirs' on the shelf above */
export const PX = 2;

export type Cell = { x: number; y: number; w: number; h: number };
/** the groups of links, each with somebody in the compartment next to it */
export type Group = "explore" | "elsewhere" | "contact";
export const GROUPS = ["explore", "elsewhere", "contact"] as const satisfies readonly Group[];

export type Plan = {
  w: number;
  words: Record<Group | "name", Cell>;
  /** where the type in each of those stands: along a ledge out from its left */
  ledges: Record<Group | "name", Omit<Cell, "h">>;
  figures: Record<Group, Cell>;
  empty: readonly Cell[];
};

/** the frame's sides and top, the wood between compartments, and the front of
 *  the drawer, which hangs at the bottom */
export const SIDE = 6;
const WOOD = 3;
export const INSIDE = 176;
export const RAIL = 19;
/** a ledge's thickness; and the words' margin, over the type and to its left */
export const LEDGE = 2;
export const PAD = 10;
export const H = SIDE + INSIDE + RAIL;

/** a column of compartments, one under another down to the rail: the last
 *  takes what's left */
function stack(x: number, w: number, ...heights: number[]): Cell[] {
  let y = SIDE;
  const cells = heights.map((h) => {
    const cell = { x, y, w, h };
    y += h + WOOD;
    return cell;
  });
  return [...cells, { x, y, w, h: SIDE + INSIDE - y }];
}
/** …and one split across */
function split({ x, y, w, h }: Cell, ...widths: number[]): Cell[] {
  let at = x;
  const cells = widths.map((width) => {
    const cell = { x: at, y, w: width, h };
    at += width + WOOD;
    return cell;
  });
  return [...cells, { x: at, y, w: x + w - at, h }];
}

/** the ledges, `type` px tall over them and as long as what's on them */
function ledges(words: Plan["words"]): Plan["ledges"] {
  const long = { name: [18, 125], explore: [13, 55], elsewhere: [13, 71], contact: [13, 55] } as const;
  // Elsewhere's has somebody's floor right over it, so it's let down a bit
  const over = (k: Group | "name") => PAD + (k === "elsewhere" ? 7 : 2);
  const under = (k: Group | "name") => ({ x: words[k].x, y: words[k].y + over(k) + long[k][0], w: PAD + long[k][1] + 4 });
  return { name: under("name"), explore: under("explore"), elsewhere: under("elsewhere"), contact: under("contact") };
}

function full(): Plan {
  const [name, a] = stack(6, 146, 82);
  const [left, explorer] = split(a, 68);
  const [explore] = stack(155, 82);
  const [elsewherer, elsewhere] = stack(240, 90, 74);
  const [contact, wide] = stack(333, 128, 100);
  const [contacter, under] = stack(464, 75, 124);
  const words = { name, explore, elsewhere, contact };
  return {
    w: 545,
    words,
    ledges: ledges(words),
    figures: { explore: explorer, elsewhere: elsewherer, contact: contacter },
    empty: [left, wide, under],
  };
}

/** a narrower window's: a column short, its figure under the address instead */
function narrow(): Plan {
  const [name, a] = stack(6, 146, 82);
  const [left, explorer] = split(a, 68);
  const [explore] = stack(155, 80);
  const [elsewherer, elsewhere] = stack(238, 84, 74);
  const [contact, c] = stack(325, 128, 97);
  const [contacter, end] = split(c, 78);
  const words = { name, explore, elsewhere, contact };
  return {
    w: 459,
    words,
    ledges: ledges(words),
    figures: { explore: explorer, elsewhere: elsewherer, contact: contacter },
    empty: [left, end],
  };
}

export const FULL = full();
export const NARROW = narrow();

export const cellsOf = (p: Plan): Cell[] => [...Object.values(p.words), ...Object.values(p.figures), ...p.empty];
