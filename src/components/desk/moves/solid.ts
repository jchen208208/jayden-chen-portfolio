import { clamp } from "@/lib/svg";
import { DESK_GREYS } from "../pixel/palette";
import { CASTS, MARKS, PIECES, SOLID_SHEET } from "../pixel/solidArt";
import type { Cut } from "../pixel/roomArt";
import { packed, parse } from "../sections/passage/stage";
import { across, AWAY, down, EYE, FRONT, seen, small, type Eye } from "./camera";
import { begin, EACH, type Box, type Gl, type How } from "./gl";
import { dips, turn, type Lathe } from "./lathe";
import { copyLive, GLASS } from "./picture";
import { canvas, COLS, ROOM_OF, ROWS } from "./room";
import { POST, SIDES, SWIVELS, THINGS, type Round, type Side, type Slab, type Thing } from "./things";

/**
 * The desk's room as a solid one, drawn from wherever you are in it (`camera.ts`).
 * Square on from the top of the page it's the same picture as ever, pixel for pixel:
 * each piece of that (`pixel/solidArt`) is cut out and put where it is in the room
 * (`things.ts`), and has sides if it has corners. If it's round it always faces you,
 * as it looks the same from anywhere, and only what's marked on it goes round. And
 * wherever you are it's in pixels, each thing's its own (`gl.ts`).
 *
 * The screens aren't in it: they're the page's own, and it has holes where they are.
 */

/** a picture: a colour to a pixel, and 0 where there's nothing */
export type Grid = { w: number; h: number; px: Uint32Array };

const INK = Object.fromEntries(Object.entries(DESK_GREYS).map(([letter, hex]) => [letter, packed(parse(hex))]));
/** what a groove makes of each grey it's cut in: a shade lighter */
const LIGHTER = new Map(["ab", "bc", "ce", "ek"].map(([to, from]) => [INK[from], INK[to]]));

const fromLetters = (w: number, h: number, letter: (x: number, y: number) => string | undefined): Grid => {
  const px = new Uint32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) px[y * w + x] = INK[letter(x, y) ?? ""] ?? 0;
  return { w, h, px };
};

/* ── the sheet it's all on ─────────────────────────────────────────────────── */

const SHEET = 1024;
function sheetOf() {
  const px = new Uint32Array(SHEET * SHEET);
  let [x, y, tall] = [0, 0, 0];
  const add = ({ w, h, px: from }: Grid) => {
    if (x + w + 2 > SHEET) [x, y, tall] = [0, y + tall, 0];
    const [u, v] = [x + 1, y + 1];
    const at = (i: number, j: number) => (i < 0 || j < 0 || i >= w || j >= h ? 0 : from[j * w + i]);
    // the colours run on a pixel past its edges, so that nothing else does there
    for (let j = -1; j <= h; j++)
      for (let i = -1; i <= w; i++) px[(v + j) * SHEET + u + i] = at(i, j) || at(i - 1, j) || at(i + 1, j) || at(i, j - 1) || at(i, j + 1) || at(i - 1, j - 1) || at(i + 1, j - 1) || at(i - 1, j + 1) || at(i + 1, j + 1);
    x += w + 2;
    tall = Math.max(tall, h + 2);
    return { u, v };
  };
  /** one flat colour: where on the sheet it is */
  const flat = Object.fromEntries(
    [...Object.entries(INK), ["", 0] as const].map(([letter, colour]) => {
      const { u, v } = add({ w: 2, h: 2, px: new Uint32Array(4).fill(colour) });
      return [letter, { u: u + 1, v: v + 1 }];
    }),
  );
  return { px, add, flat };
}
type Sheet = ReturnType<typeof sheetOf>;

/** the columns of a row there's something at, from and to */
type Runs = (readonly [number, number])[];
const runsOf = ({ w, px }: Grid, y: number): Runs => {
  const runs: Runs = [];
  for (let x = 0; x < w; x++) {
    if (!px[y * w + x]) continue;
    const from = x;
    while (x < w && px[y * w + x]) x++;
    runs.push([from, x]);
  }
  return runs;
};
/** rows that are the same, together */
const bandsOf = (grid: Grid) => {
  const bands: { y0: number; y1: number; runs: Runs }[] = [];
  for (let y = 0; y < grid.h; y++) {
    const runs = runsOf(grid, y);
    const last = bands[bands.length - 1];
    if (last && String(last.runs) === String(runs)) last.y1 = y + 1;
    else bands.push({ y0: y, y1: y + 1, runs });
  }
  return bands;
};

/* ── what has corners ──────────────────────────────────────────────────────── */

type Put = (x: number, y: number, z: number, u: number, v: number, light?: number) => void;

/** `grid` cut out, from (0, 0) at its corner: its front, and its sides back from
 *  there. No two bits of it have a gap between them, whichever way it's seen: they
 *  meet at the same corners */
function cutOut(grid: Grid, on: { u: number; v: number }, { z: [z0, z1], left, right, sides, dim, glass }: Pick<Slab, "z" | "left" | "right" | "sides" | "dim" | "glass">, sheet: Sheet, put: Put) {
  const deep = Math.max(1, Math.round(z1 - z0));
  const light = dim ? 0.62 : 1;
  const face = (side: Side | false | undefined, plain: Side) => {
    if (side === false || z1 === z0) return null;
    const of = fromLetters(deep, grid.h, (i, j) => (side ?? plain)(i, j, deep, grid.h));
    return { of, ...sheet.add(of) };
  };
  const [lit, unlit] = [face(left, SIDES.left), face(right, SIDES.right)];
  const quad = (a: Parameters<Put>, b: Parameters<Put>, c: Parameters<Put>, d: Parameters<Put>) => {
    for (const corner of [a, b, c, a, c, d]) put(...corner);
  };
  const upright = (side: typeof lit, x: number, y0: number, y1: number) => {
    if (!side) return;
    const { of, u, v } = side;
    // all of it, if it's all there, or else what is
    for (let y = y0; y < y1; y++) {
      const runs = runsOf(of, y);
      const from = y;
      if (runs.length === 1 && runs[0][1] - runs[0][0] === deep) while (y + 1 < y1 && runsOf(of, y + 1)[0]?.[1] === deep && runsOf(of, y + 1)[0][0] === 0) y++;
      for (const [a, b] of runs) {
        const [za, zb] = [z0 + ((z1 - z0) * a) / deep, z0 + ((z1 - z0) * b) / deep];
        quad([x, from, za, u + a, v + from, light], [x, from, zb, u + b, v + from, light], [x, y + 1, zb, u + b, v + y + 1, light], [x, y + 1, za, u + a, v + y + 1, light]);
      }
    }
  };
  const bands = bandsOf(grid);
  bands.forEach(({ y0, y1, runs }, i) => {
    const [over, under] = [bands[i - 1]?.runs ?? [], bands[i + 1]?.runs ?? []];
    runs.forEach(([a, b], n) => {
      // (what's round a hole for a screen isn't to be seen: that comes up to its front)
      const outer = sides || glass;
      if (!outer || n === 0) upright(lit, a, y0, y1);
      if (!outer || n === runs.length - 1) upright(unlit, b, y0, y1);
      if (sides) return;
      const cuts = (others: Runs) => [a, ...others.flat().filter((x) => x > a && x < b), b];
      const [top, foot] = [cuts(over), cuts(under)];
      // the front, corner by corner along both its edges
      const at = (x: number, y: number) => put(x, y, z1, on.u + x, on.v + y, light);
      for (let [p, q] = [0, 0]; p < top.length - 1 || q < foot.length - 1; ) {
        if (q === foot.length - 1 || (p < top.length - 1 && top[p + 1] <= foot[q + 1])) {
          at(top[p], y0);
          at(top[++p], y0);
          at(foot[q], y1);
        } else {
          at(foot[q], y1);
          at(top[p], y0);
          at(foot[++q], y1);
        }
      }
      // what of it there's nothing over, and nothing under
      if (z1 === z0) return;
      for (const [edge, y, others, letter] of [[top, y0, over, "c"], [foot, y1, under, "k"]] as const)
        for (let p = 0; p < edge.length - 1; p++) {
          const mid = (edge[p] + edge[p + 1]) / 2;
          const there = (some: Runs) => some.some(([from, to]) => mid > from && mid < to);
          if (there(others) || (glass && (letter === "c" ? bands.slice(0, i) : bands.slice(i + 1)).some((band) => there(band.runs)))) continue;
          const { u, v } = sheet.flat[letter];
          quad([edge[p], y, z0, u, v, light], [edge[p + 1], y, z0, u, v, light], [edge[p + 1], y, z1, u, v, light], [edge[p], y, z1, u, v, light]);
        }
    });
  });
}

/* ── what's round ──────────────────────────────────────────────────────────── */

/** as it's painted: a band of rows, and the columns either side of its middle */
type Ring = { y0: number; y1: number; left: number; right: number };
type Turned = {
  /** what it's flat at, how much further out its middle is, and its column */
  flat: number;
  comes: number;
  x: number;
  /** how far it goes down to stand on the floor */
  falls: number;
  /** its picture's column `x`, and row 0, on the sheet */
  on: { u: number; v: number };
  rings: Ring[];
  lathe: Lathe | null;
  leaf: { mid: number[]; half: number[]; foot: number; tip: number } | null;
};

/** a picture's colours with its outline left out, and what it goes round there instead:
 *  but for a line all along the top of it, which is a line and not just its edge */
function withoutOutline({ w, h, px }: Grid) {
  const at = (x: number, y: number) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : px[y * w + x]);
  const bare = px.map((c, i) => {
    const [x, y] = [i % w, Math.floor(i / w)];
    return at(x - 1, y) && at(x + 1, y) && at(x, y - 1) && at(x, y + 1) ? c : 0;
  });
  for (let y = 0; y < h; y++) {
    const left = Array.from({ length: w }, (_, x) => x).filter((x) => bare[y * w + x]);
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (!px[i] || bare[i]) continue;
      if (left.length) bare[i] = bare[y * w + left.reduce((best, one) => (Math.abs(one - x) < Math.abs(best - x) ? one : best))];
      else bare[i] = (y && bare[i - w]) || px[i];
    }
  }
  return bare;
}

/** how far round something at `x` of `r` is */
const roundTo = (x: number, r: number) => Math.asin(clamp(x / r, -1, 1));

function roundOf(thing: Thing, flat: number, part: Round, { x, y, sx, sy }: Cut, sheet: Uint32Array, on: Sheet): Turned {
  const cut = PIECES[thing.of as keyof typeof PIECES][part.of as never] as Cut;
  const [[c0, c1], [r0, r1]] = [part.cols ?? [0, cut.w], part.rows ?? [0, cut.h]];
  const grid: Grid = { w: c1 - c0, h: r1 - r0, px: new Uint32Array((c1 - c0) * (r1 - r0)) };
  for (let j = 0; j < grid.h; j++) for (let i = 0; i < grid.w; i++) grid.px[j * grid.w + i] = sheet[(sy + r0 + j) * SOLID_SHEET.w + sx + c0 + i];
  const mid = part.x ?? x + (c0 + c1) / 2;
  const [left, top] = [x + c0, y + r0];
  const marked = MARKS[thing.of as keyof typeof MARKS];
  const cactus = thing.of === "cactus";
  if (marked && cactus && part.of === "trunk")
    // (too thin to see go round)
    marked.rows.forEach((row, j) => [...row].forEach((l, i) => l !== "." && (grid.px[(marked.y + j - top) * grid.w + marked.x + i - left] = INK[l])));
  const drawn = on.add(grid);
  const turned: Turned = {
    flat,
    comes: part.round - flat,
    x: mid,
    falls: thing.stands === undefined ? 0 : fallen(thing.stands),
    on: { u: drawn.u + mid - left, v: drawn.v - top },
    rings: (part.leaf === undefined ? bandsOf(grid) : Array.from({ length: grid.h }, (_, j) => ({ y0: j, y1: j + 1, runs: runsOf(grid, j) })))
      .filter(({ runs }) => runs.length)
      .map(({ y0, y1, runs }) => ({ y0: top + y0, y1: top + y1, left: left + runs[0][0] - mid, right: left + runs[runs.length - 1][1] - mid })),
    lathe: null,
    leaf: null,
  };
  if (part.leaf !== undefined) {
    // the middle of it and how wide it is at each row's edge, going up it, with no
    // steps
    const smooth = (of: number[]) =>
      Array.from({ length: of.length + 1 }, (_, j) => {
        const by = Math.max(1, Math.min(7, j, of.length - j));
        const near = of.slice(Math.max(0, j - by), Math.min(of.length, j + by));
        return near.reduce((a, b) => a + b, 0) / near.length;
      });
    turned.leaf = { mid: smooth(turned.rings.map((r) => (r.left + r.right) / 2)), half: smooth(turned.rings.map((r) => (r.right - r.left) / 2)), foot: part.leaf[0], tip: part.leaf[1] };
  }
  if (part.turned) {
    const { sun, mouth, ribs } = part.turned;
    const bands: Lathe["bands"] = [];
    const bare = sun ? withoutOutline(grid) : grid.px;
    let was = "";
    for (let j = 0; j < grid.h; j++) {
      const row = [...bare.subarray(j * grid.w, (j + 1) * grid.w)];
      const runs = runsOf(grid, j);
      if (!runs.length) continue;
      if (String(row) === was && bands[bands.length - 1].y1 === top + j) {
        bands[bands.length - 1].y1++;
        continue;
      }
      was = String(row);
      const [l, r] = [runs[0][0], runs[runs.length - 1][1]];
      const middle = (l + r) / 2;
      const across: Lathe["bands"][number]["across"] = [];
      for (let i = l; i < r; i++) {
        const from = i;
        while (i + 1 < r && row[i + 1] === row[from]) i++;
        across.push({ from: from - middle, to: i + 1 - middle, ink: row[from] });
      }
      bands.push({ y0: top + j, y1: top + j + 1, r: (r - l) / 2, off: left + middle - mid, across });
    }
    const marks: Lathe["marks"] = [];
    const rad = (a: number) => (a * Math.PI) / 180;
    marked?.rows.forEach((row, j) => {
      const y0 = marked.y + j;
      const { r, off } = bands.find((b) => y0 >= b.y0 && y0 < b.y1)!;
      // (as wide as it is halfway down it, really, and no wider or narrower with it)
      const whole = bands.find((b) => marked.y + 15 >= b.y0 && marked.y + 15 < b.y1)!.r;
      const rib = (at: number, to: number, is: number) => marks.push({ y0, y1: y0 + 1, at, to, is: rad(is) - 0.55 / r, till: rad(is) + 0.55 / r, ink: null });
      const seen = new Set<number>();
      for (let i = 0; i < row.length; i++) {
        if (row[i] === ".") continue;
        const from = i;
        while (row[i + 1] === row[from]) i++;
        const [a, b] = [from, i + 1].map((v) => marked.x + v - mid - off);
        if (ribs && row[from] !== "m") {
          // (a pixel or two of the one rib)
          const side = Math.sign(a + b);
          if (!seen.has(side)) rib(roundTo(a, r), roundTo(b, r), ribs[0] * side);
          seen.add(side);
        } else marks.push({ y0, y1: y0 + 1, at: roundTo(a, r), to: roundTo(b, r), is: roundTo(a, whole), till: roundTo(b, whole), ink: INK[row[from]] });
      }
      // and the ones there are no sight of from the front
      for (const at of ribs?.slice(1) ?? []) for (const way of [-1, 1]) rib(rad(at * way), rad(at * way), at * way);
    });
    turned.lathe = {
      bands,
      marks,
      mouth: mouth ? { ...mouth, rim: INK[mouth.rim], wall: INK[mouth.wall], floor: INK[mouth.floor] } : null,
      sun: !!sun,
      lighter: LIGHTER,
    };
  }
  return turned;
}

/* ── the room ──────────────────────────────────────────────────────────────── */

/** how far down something standing `z` out has to go to be on the one floor: it's drawn
 *  as if they were all on the one line */
const fallen = (z: number) => (ROOM_OF.floor.y - EYE) * (1 - small(z));
const isRound = (part: Slab | Round): part is Round => "round" in part;
/** how far apart the pieces of a thing are while it's flat, so that they're in order */
const APART = 0.15;
/** corners there's room for, of what's worked out afresh each time */
const MOST = 24000;
/** the lamp's bulb: its middle, how far out it is while it's flat, the row under the
 *  shade, how far in that goes, a pixel of the bulb once it's lit, and how far over the
 *  chain is */
const LAMP = { x: 245.5, flat: 12.7, foot: 43, wide: 6, lit: [245.5, 45.5], chain: 5 } as const;
/** the notes off the speaker, from the live picture's row `ROWS` on */
const NOTES = { x: 305, y: 45, w: 48, h: 34 } as const;
/** pixels there's room for, of all of them, each thing by itself */
const BOARD = { w: 512, h: 256 } as const;

/** some of a thing that's in the same pixels */
type Bit = {
  name: string;
  /** its corners, and those of what's cast on it: the first of them, and how many */
  solid: [number, number];
  cast: [number, number];
  round: Turned[];
  /** corners it's all within, but for what's round, `HULL` numbers to each */
  hull: number[];
  /** its middle, how far out it is while it's flat, and how much further that comes */
  x: number;
  flat: number;
  comes: number;
  /** it goes round with the chair's top */
  swivels: boolean;
  /** there's a hole in it */
  glass: boolean;
  /** how much nearer than it is it counts as, next to other things */
  lift: number;
};
/** what's on the desk is a pixel or so lower than the top of that is in places, once
 *  they're both in pixels: so it counts as this much nearer, and stands on it whole */
const LIFT = 24;
/** to a corner of what a thing's within: as `EACH`, without its colour */
const HULL = 5;

export function solidRoom(sheet: HTMLImageElement) {
  const el = document.createElement("canvas");
  el.className = "mv-solid";
  el.setAttribute("aria-hidden", "true");
  const art = canvas(SOLID_SHEET.w, SOLID_SHEET.h);
  art.ctx.drawImage(sheet, 0, 0);
  const from = new Uint32Array(art.ctx.getImageData(0, 0, SOLID_SHEET.w, SOLID_SHEET.h).data.buffer);

  /* ── what there is ── */
  const on = sheetOf();
  const all: number[] = [];
  const bits: Bit[] = [];
  const gridOf = ({ w, h, sx, sy }: Cut, c0 = 0, r0 = 0): Grid => ({ w, h, px: Uint32Array.from({ length: w * h }, (_, i) => from[(sy + r0 + Math.floor(i / w)) * SOLID_SHEET.w + sx + c0 + (i % w)]) });
  const cornersOf = (add: () => void): [number, number] => {
    const first = all.length / EACH;
    add();
    return [first, all.length / EACH - first];
  };
  /** the four corners of something flat, twice over: `[0, 0]` to `[w, h]` */
  const both = (w: number, h: number) => [[0, 0], [w, 0], [w, h], [0, 0], [w, h], [0, h]] as const;
  for (const thing of THINGS) {
    const falls = thing.stands === undefined ? 0 : fallen(thing.stands);
    // which of its pieces go together
    const groups: { swivels: boolean; of: { part: Slab | Round; i: number }[] }[] = [];
    let last: (typeof groups)[number] | null = null;
    thing.parts.forEach((part, i) => {
      const swivels = thing.of === "chair" && (SWIVELS as readonly string[]).includes(part.of);
      const group = thing.of === "chair" ? groups.find((g) => g.swivels === swivels) : part.apart ? null : last;
      if (group) group.of.push({ part, i });
      else groups.push((last = { swivels, of: [{ part, i }] }));
    });
    groups.forEach(({ swivels, of }, n) => {
      const bit: Bit = { name: `${thing.of}${n || ""}`, solid: [0, 0], cast: [0, 0], round: [], hull: [], x: 0, flat: thing.flat + of[0].i * APART, comes: 0, swivels, glass: false, lift: thing.up ? LIFT : 0 };
      const [wide, deep] = [[Infinity, -Infinity], [Infinity, -Infinity]];
      const within = (is: number[], ...some: number[]) => ([is[0], is[1]] = [Math.min(is[0], ...some), Math.max(is[1], ...some)]);
      bit.solid = cornersOf(() => {
        for (const { part, i } of of) {
          const cut = PIECES[thing.of as keyof typeof PIECES][part.of as never] as Cut;
          const flat = thing.flat + i * APART;
          const [[c0, c1], [r0, r1]] = [part.cols ?? [0, cut.w], part.rows ?? [0, cut.h]];
          within(wide, cut.x + c0, cut.x + c1);
          if (isRound(part)) {
            within(deep, part.round);
            bit.round.push(roundOf(thing, flat, part, cut, from, on));
            continue;
          }
          within(deep, ...part.z);
          const grid = gridOf({ ...cut, w: c1 - c0, h: r1 - r0 }, c0, r0);
          /** where it is there */
          const at = (x: number, y: number, z: number) => {
            let [a, out] = [across(cut.x + c0 + x, flat), z];
            if (part.out) [a, out] = [POST.x - (z - POST.z) * part.out, POST.z + (a - POST.x) * part.out];
            return [a, down(cut.y + r0 + y, flat), flat, out - flat, falls];
          };
          cutOut(grid, on.add(grid), part, on, (x, y, z, u, v, light = 1) => all.push(...at(x, y, z), u, v, light));
          for (const x of [0, grid.w]) for (const y of [0, grid.h]) for (const z of part.z) bit.hull.push(...at(x, y, z));
          if (!part.glass) continue;
          // nothing, in front of whatever's behind it: and as far forward as it goes, so
          // there's none of how deep that is to see
          bit.glass = true;
          const { x, y, w, h } = GLASS[Number(thing.of.slice(6)) - 1];
          const { u, v } = on.flat[""];
          const z = flat - 0.06;
          for (const [a, d] of both(w, h)) all.push(across(x + a, flat), down(y + d, flat), z, part.z[1] - 0.05 - z, falls, u, v, 1);
        }
      });
      // what's cast on them, just in front of what it's on
      bit.cast = cornersOf(() => {
        for (const [name, cut] of Object.entries(CASTS[thing.of] ?? {})) {
          const i = thing.parts.findLastIndex((part) => part.of === name && !("out" in part));
          const part = of.find((one) => one.i === i)?.part;
          if (!part) continue;
          const flat = thing.flat + i * APART + 0.05;
          const out = (isRound(part) ? part.round : part.z[1]) + 0.05;
          const grid = gridOf(cut);
          cutOut(grid, on.add(grid), { z: [0, 0] }, on, (x, y, _, u, v) => all.push(across(cut.x + x, flat), down(cut.y + y, flat), flat, out - flat, falls, u, v, 1));
        }
      });
      bit.x = (wide[0] + wide[1]) / 2;
      bit.comes = (deep[0] + deep[1]) / 2 - bit.flat;
      bits.push(bit);
    });
  }
  // the edge of the floor
  {
    const { x, y, w, h } = ROOM_OF.floor;
    const { u, v } = on.flat.c;
    const hull = both(w, h).flatMap(([a, d]) => [across(x + a, 0), down(y + d, 0), 0, 0, fallen(0)]);
    const solid = cornersOf(() => both(w, h).forEach((_, i) => all.push(...hull.slice(i * HULL, (i + 1) * HULL), u, v, 1)));
    bits.push({ name: "floor", solid, cast: [0, 0], round: [], hull, x: x + w / 2, flat: 0, comes: 0, swivels: false, glass: false, lift: 0 });
  }
  // and what comes out of the speaker
  bits.push({ name: "notes", solid: [0, 0], cast: [0, 0], round: [], hull: [], x: NOTES.x + NOTES.w / 2, flat: 24.2, comes: 0, swivels: false, glass: false, lift: LIFT });

  const flats = new Map(Object.entries(INK).map(([letter, ink]) => [ink, on.flat[letter]]));

  /* ── what changes ── */
  const [lit, notes] = [canvas(COLS, ROWS), canvas(COLS, ROWS)];
  const shown = canvas(COLS, ROWS + NOTES.h);
  let was = new Uint32Array(0);

  /* ── drawing it ── */
  let kit: { gl: Gl; kept: ReturnType<Gl["corners"]>; fresh: ReturnType<Gl["corners"]>; sheet: ReturnType<Gl["sheet"]>; live: ReturnType<Gl["sheet"]>; things: ReturnType<Gl["things"]> } | null = null;
  const start = () => {
    const gl = begin(el);
    kit = gl && {
      gl,
      kept: gl.corners(new Float32Array(all)),
      fresh: gl.corners(MOST),
      sheet: gl.sheet(SHEET, SHEET, new Uint8Array(on.px.buffer)),
      live: gl.sheet(COLS, ROWS + NOTES.h, null),
      things: gl.things(BOARD.w, BOARD.h),
    };
    was = new Uint32Array(0);
    return !!kit;
  };
  if (!start()) return null;
  el.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    kit = null;
  });
  el.addEventListener("webglcontextrestored", start);

  const fresh = new Float32Array(MOST * EACH);
  let many = 0;
  const corner = (x: number, y: number, z: number, u: number, v: number, light = 1) => {
    if (many === MOST) return;
    // (one at a time: it's done thousands of times a frame)
    const i = many++ * EACH;
    fresh[i] = x;
    fresh[i + 1] = y;
    fresh[i + 2] = z;
    fresh[i + 5] = u;
    fresh[i + 6] = v;
    fresh[i + 7] = light;
  };

  /** which way round something looks from there, and what puts its corners down:
   *  `o` across from its middle, `to` out from the wall there, `near` toward you */
  const seenFrom = (eye: Eye, { thick, level }: How) => {
    const [cos, sin] = [Math.cos(eye.yaw), Math.sin(eye.yaw)];
    return (x: number, flat: number, comes: number, falls: number) => {
      const s = small(flat);
      const [cx, cz] = [across(x, flat), flat + comes * thick];
      const [dx, dz] = [cx - eye.x, cz - eye.z];
      const angle = eye.yaw + thick * Math.atan2(dx * cos + dz * sin, dx * sin - dz * cos);
      const at = (o: number, y: number, u: number, v: number, near = 0, a = 0, to = 0) =>
        corner(cx + (a + o * cos) * s - near * sin, down(y, flat) + falls * level, cz + to * thick + o * sin * s + near * cos, u, v);
      /** upright, from one row to another */
      const strip = (l: number, r: number, y0: number, y1: number, [ul, ur, v0, v1]: readonly [number, number, number, number], near = 0) => {
        at(l, y0, ul, v0, near);
        at(r, y0, ur, v0, near);
        at(r, y1, ur, v1, near);
        at(l, y0, ul, v0, near);
        at(r, y1, ur, v1, near);
        at(l, y1, ul, v1, near);
      };
      /** on something turned: `o` across from its middle and `near` toward you, as you
       *  see it from where you are */
      const [c, d] = [Math.cos(angle), Math.sin(angle)];
      const on = (o: number, near: number, y: number, u: number, v: number, lift = 0, light = 1) => {
        const out = near * thick;
        corner(cx + (o * c - out * d) * s - lift * d, down(y, flat) + dips(y, out) * s + falls * level, cz + (o * d + out * c) * s + lift * c, u, v, light);
      };
      return { angle, at, strip, on };
    };
  };
  const allRound = (some: readonly Turned[], about: ReturnType<typeof seenFrom>, thick: number) => {
    for (const { flat, comes, x, falls, on: { u, v }, rings, lathe, leaf } of some) {
      const { angle, at, strip, on: put } = about(x, flat, comes, falls);
      if (leaf) {
        // (the steps it's drawn in go up it across the way it leans, so there's less
        // of them the less of that you see)
        const plain = 1 - Math.abs(Math.cos(angle));
        rings.forEach(({ y0, y1, left, right }, j) => {
          const [top, foot] = [j, j + 1].map((k) => {
            const [mid, half] = [leaf.mid[k], leaf.half[k]];
            return { mid, l: (left - mid) * (1 - plain) - half * plain, r: (right - mid) * (1 - plain) + half * plain, out: leaf.foot + leaf.tip * (1 - k / rings.length) ** 1.5 };
          });
          const put = ({ mid, l, r, out }: typeof top, y: number, far: boolean) => at(far ? r : l, y, u + (far ? right : left), v + y, 0, mid, out);
          put(top, y0, false);
          put(top, y0, true);
          put(foot, y1, true);
          put(top, y0, false);
          put(foot, y1, true);
          put(foot, y1, false);
        });
        continue;
      }
      if (lathe) {
        turn(lathe, angle, thick, (ink) => flats.get(ink)!, (o, y) => ({ u: u + o, v: v + y }), (o, near, y, is, lift) => put(o, near, y, is.u, is.v, lift, lathe.sun && thick ? -1 : 1));
        continue;
      }
      for (const { y0, y1, left, right } of rings) strip(left, right, y0, y1, [u + left, u + right, v + y0, v + y1]);
    }
  };

  /** what's lit or moving on some of it, over the rest */
  const lights = (name: string, about: ReturnType<typeof seenFrom>, { thick, level }: How) => {
    const flatly = (x: number, y: number, w: number, h: number, flat: number, z: number, falls: number) => {
      const out = flat + (z - flat) * thick;
      for (const [a, d] of both(w, h)) corner(across(x + a, flat), down(y + d, flat) + falls * level, out, x + a, y + d);
    };
    if (name === "pc") {
      const { x, y, w, h } = ROOM_OF.pc;
      flatly(x, y, w, h, 46.05, 46.05, fallen(46));
    }
    if (name === "printer") {
      const { x, y, w } = ROOM_OF.printer;
      const foot = PIECES.printer.base;
      // (behind its glass, and on its front)
      flatly(x, y, w, foot.y - y, 82.85, 60, fallen(84));
      flatly(foot.x, foot.y, foot.w, foot.h, 82.65, 84.05, fallen(84));
    }
    if (name === "lamp1") {
      // its chain, round where it hangs; the light up inside the shade; and the bulb
      const lamp = about(LAMP.x, LAMP.flat, 0, 0);
      const chain = [LAMP.chain * Math.cos(lamp.angle), -LAMP.chain * Math.sin(lamp.angle) * thick] as const;
      lamp.strip(chain[0] - 0.5, chain[0] + 0.5, 43, 52, [250, 251, 43, 52], chain[1] + 0.05);
      const { foot, wide, lit: [u, v] } = LAMP;
      for (let k = 9; k < 27; k++) {
        const [p, q] = [k, k + 1].map((n) => [Math.sin((n * Math.PI) / 18) * wide, Math.cos((n * Math.PI) / 18) * wide]);
        for (const [[o, near], y] of [[p, foot - 1], [q, foot - 1], [q, foot - 6], [p, foot - 1], [q, foot - 6], [p, foot - 6]] as const) lamp.on(o, near, y, u, v, 0.03, 0.5);
      }
      lamp.strip(-3.5, 3.5, foot, 48, [242, 249, foot, 48], 0.05);
      // (and as much of that as there is to see up there)
      if (thick) lamp.strip(-3.5, 3.5, foot - 2, foot, [242, 249, foot + 0.1, foot + 0.9]);
    }
    if (name === "notes") {
      const { x, y, w, h } = NOTES;
      about(319.5, 24.2, 0, 0).strip(x - 319.5, x + w - 319.5, y, y + h, [x, x + w, ROWS, ROWS + h]);
    }
  };

  /* ── each by itself ── */
  /** some of it, as it's drawn this time: where in the frame it is and what on the
   *  board, how far off, and which of `fresh` are what's round and what's lit */
  type Shot = { bit: Bit; box: Box; on: Box; far: number; round: [number, number]; lit: [number, number] };
  /** what `bit` is within, as it's seen from `eye` */
  const boundsOf = ({ hull }: Bit, [first, count]: [number, number], { x, z, yaw, at, lens }: Eye, { thick, level }: How, by: number) => {
    const [cos, sin, c, s] = [Math.cos(yaw), Math.sin(yaw), Math.cos(by), Math.sin(by)];
    let [left, right, top, foot] = [Infinity, -Infinity, Infinity, -Infinity];
    const add = (a: number, d: number, o: number) => {
      const far = (a - x) * sin - (o - z) * cos;
      const [px, py] = [at.x + (lens * ((a - x) * cos + (o - z) * sin)) / far, at.y + (lens * (d - EYE)) / far];
      if (px < left) left = px;
      if (px > right) right = px;
      if (py < top) top = py;
      if (py > foot) foot = py;
    };
    for (let i = 0; i < hull.length; i += HULL) {
      const [a, o] = [hull[i] - POST.x, hull[i + 2] + hull[i + 3] - POST.z];
      add(POST.x + a * c - o * s, hull[i + 1] + hull[i + 4] * level, hull[i + 2] + thick * (POST.z + o * c + a * s - hull[i + 2]));
    }
    for (let i = first * EACH; i < (first + count) * EACH; i += EACH) add(fresh[i], fresh[i + 1], fresh[i + 2]);
    return { x: left, y: top, w: right - left, h: foot - top };
  };
  /** draws them, each where it's to go on the board */
  const drawAll = (shots: readonly Shot[], tall: number, eye: Eye, how: How, swivel: number) => {
    const { gl, kept, fresh: afresh, sheet: whole, live, things } = kit!;
    afresh.fill(fresh, many);
    things.begin(tall);
    gl.shows(1);
    whole.use();
    gl.over(false);
    for (const { bit, on, box, round } of shots) {
      things.look(eye, on, box, how);
      gl.turned(POST.x, POST.z, bit.swivels ? swivel : 0);
      kept.draw(bit.solid);
      gl.turned(0, 0, 0);
      afresh.draw(round);
    }
    gl.over(true);
    if (how.thick < 1) {
      gl.shows(1 - how.thick);
      for (const { bit, on, box } of shots) {
        if (!bit.cast[1]) continue;
        things.look(eye, on, box, how);
        gl.turned(POST.x, POST.z, bit.swivels ? swivel : 0);
        kept.draw(bit.cast);
      }
      gl.turned(0, 0, 0);
      gl.shows(1);
    }
    live.use();
    for (const { on, box, lit } of shots) {
      if (!lit[1]) continue;
      things.look(eye, on, box, how);
      afresh.draw(lit);
    }
    things.done(tall);
  };

  return {
    el,
    /** looks at what's lit and moving: whether it's any different */
    look(desk: HTMLElement) {
      copyLive(desk, lit.ctx, notes.ctx);
      const { x, y, w, h } = NOTES;
      shown.ctx.clearRect(0, 0, COLS, ROWS + h);
      shown.ctx.drawImage(lit.el, 0, 0);
      shown.ctx.drawImage(notes.el, x, y, w, h, x, ROWS, w, h);
      const now = new Uint32Array(shown.ctx.getImageData(0, 0, COLS, ROWS + h).data.buffer);
      if (now.length === was.length && now.every((c, i) => c === was[i])) return false;
      was = now;
      kit?.live.paint(0, 0, shown.el);
      return true;
    },
    /** the room from `eye`, over a part of the frame. `swivel`: how far the chair's
     *  turned by itself */
    draw(eye: Eye, part: Box, how: How, swivel: number) {
      if (!kit) return;
      many = 0;
      const about = seenFrom(eye, how);
      const shots: Shot[] = [];
      for (const bit of bits) {
        const first = many;
        allRound(bit.round, about, how.thick);
        const then = many;
        lights(bit.name, about, how);
        const box = boundsOf(bit, [first, many - first], eye, how, bit.swivels ? swivel : 0);
        if (box.x > part.x + part.w || box.x + box.w < part.x || box.y > part.y + part.h || box.y + box.h < part.y) {
          many = first;
          continue;
        }
        // a whole number of its pixels each way, as near as can be to the size they are
        // where it is: so its edges are where they'd be if it weren't in pixels
        const { far } = seen(eye, [across(bit.x, bit.flat), EYE, bit.flat + bit.comes * how.thick]);
        const size = (eye.lens * small(bit.flat)) / far;
        const [w, h] = [box.w, box.h].map((is) => Math.max(1, Math.round(is / size)));
        shots.push({ bit, box, on: { x: 0, y: 0, w, h }, far, round: [first, then - first], lit: [then, many - then] });
      }
      // side by side on the board, the tallest first, with a pixel of nothing round each,
      // and round all of them
      let [x, y, tall] = [1, 1, 0];
      for (const { on } of [...shots].sort((a, b) => b.on.h - a.on.h)) {
        on.w = Math.min(on.w, BOARD.w - 4);
        if (x + on.w + 3 > BOARD.w) [x, y, tall] = [1, y + tall, 0];
        [on.x, on.y] = [x + 1, y + 1];
        x += on.w + 2;
        tall = Math.max(tall, on.h + 2);
      }
      drawAll(shots, Math.min(BOARD.h, y + tall + 1), eye, how, swivel);
      const { things } = kit;
      things.page(part);
      for (const { bit, on, box, far } of shots.sort((a, b) => b.far - a.far)) {
        const [px, py] = [box.w / on.w, box.h / on.h];
        things.put({ x: on.x - 1, y: on.y - 1, w: on.w + 2, h: on.h + 2 }, { x: box.x - px, y: box.y - py, w: box.w + px * 2, h: box.h + py * 2 }, { through: bit.glass, far, lift: bit.lift });
      }
    },
    /** just the chair, with its top turned `by`, as it's seen from the top of the page,
     *  in the desk's own pixels */
    chair(by: number) {
      if (!kit) return;
      const [eye, how] = [{ x: COLS / 2, z: FRONT + AWAY, yaw: 0, at: { x: COLS / 2, y: EYE }, lens: AWAY }, { thick: 1, level: 0 }];
      const box = { x: 0, y: 0, w: COLS, h: ROWS };
      many = 0;
      const shots = bits
        .filter(({ name }) => name.startsWith("chair"))
        .map((bit): Shot => {
          const first = many;
          allRound(bit.round, seenFrom(eye, how), how.thick);
          return { bit, box, on: box, far: 0, round: [first, many - first], lit: [0, 0] };
        });
      drawAll(shots, ROWS, eye, how, by);
      kit.things.page(box);
      kit.things.put(box, box, { through: false, far: AWAY, lift: 0 });
    },
    remove() {
      kit?.gl.gl.getExtension("WEBGL_lose_context")?.loseContext();
      kit = null;
      el.remove();
    },
  };
}
export type SolidRoom = NonNullable<ReturnType<typeof solidRoom>>;
