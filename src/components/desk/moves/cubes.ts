import { DESK_GREYS } from "../pixel/palette";
import { CHAIRS, ROOM, type Cut } from "../pixel/roomArt";
import { MARKS, PIECES, SOLID_SHEET } from "../pixel/solidArt";
import { parse } from "../sections/passage/stage";
import { canvas, roomSheet } from "./room";
import { POST, SIDES, THINGS, type Ink, type Leaf, type Part, type Round, type Side, type Slab, type Thing } from "./things";

/**
 * The desk's things made out of cubes, one to each of its art pixels: a thing's front is
 * its own picture, and it goes back from there (`things.ts`). Its pixels are part of it,
 * so when it turns they turn with it, and a straight edge stays one straight line.
 *
 * What's drawn is the outside faces of the cubes. Ones that match those beside them are
 * joined up, so there's far less to draw.
 */

const INKS = Object.keys(DESK_GREYS) as Ink[];
/** an ink as a number, and 0 for none */
const no = (ink: Ink) => INKS.indexOf(ink) + 1;
const RGB = [[0, 0, 0], ...INKS.map((ink) => parse(DESK_GREYS[ink]))];
const BY_COLOUR = new Map(RGB.map(([r, g, b], n) => [(r << 16) | (g << 8) | b, n]));
/** the same ink with less light on it */
const DIMMED = [0, ...INKS.map((ink) => no(({ a: "b", m: "d", b: "d", d: "c", c: "e", e: "k", k: "k" } as const)[ink]))];

type Picture = { w: number; h: number; at: (x: number, y: number) => number };
/** a sheet's pixels, as inks */
function inksOf(img: HTMLImageElement) {
  const { ctx, el } = canvas(img.naturalWidth, img.naturalHeight);
  ctx.drawImage(img, 0, 0);
  const { data } = ctx.getImageData(0, 0, el.width, el.height);
  const inks = Uint8Array.from({ length: el.width * el.height }, (_, i) => (data[i * 4 + 3] ? (BY_COLOUR.get((data[i * 4] << 16) | (data[i * 4 + 1] << 8) | data[i * 4 + 2]) ?? 0) : 0));
  return ({ w, h, sx, sy }: Cut): Picture => ({ w, h, at: (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : inks[(sy + y) * el.width + sx + x]) });
}

/* ── filling them in ───────────────────────────────────────────────────────── */

/** a piece, and what it takes to say what's on its sides */
type Made = { part: Part; z0: number; deep: number; y0: number; h: number; body: number; middle: number };

/** the cubes of a thing: which piece each is some of, counting from 1, and its inks,
 *  from in front and from the side. In a box from (x0, y0, z0) */
function cubes(x0: number, y0: number, z0: number, w: number, h: number, d: number) {
  const of = new Uint8Array(w * h * d);
  const [front, side] = [new Uint8Array(of.length), new Uint8Array(of.length)];
  const i = (x: number, y: number, z: number) => (x < x0 || y < y0 || z < z0 || x >= x0 + w || y >= y0 + h || z >= z0 + d ? -1 : ((z - z0) * h + y - y0) * w + x - x0);
  return {
    x0, y0, z0, w, h, d, of, front, side, i,
    put(x: number, y: number, z: number, n: number, ink: number, aside = ink) {
      const at = i(x, y, z);
      if (at < 0) throw new Error(`a cube out of its box: ${x}, ${y}, ${z}`);
      of[at] = n;
      front[at] = ink;
      side[at] = aside;
    },
  };
}
type Cubes = ReturnType<typeof cubes>;
type Put = Cubes["put"];

const isRound = (part: Part): part is Round => "round" in part;
const isLeaf = (part: Part): part is Leaf => "leaf" in part;

const slab = (part: Slab, art: Picture, x: number, y: number, n: number, put: Put) => {
  const [z0, z1] = part.z;
  for (let j = 0; j < art.h; j++)
    for (let i = 0; i < art.w; i++) {
      const is = art.at(i, j);
      if (!is) continue;
      const ink = part.dim ? DIMMED[is] : is;
      const inside = part.inset && Math.min(i, j, art.w - 1 - i, art.h - 1 - j) >= part.inset[0] ? part.inset[1] : 0;
      const to = z1 - Math.max(inside, part.sunk?.[INKS[is - 1]] ?? 0);
      for (let z = z0; z < to; z++) {
        if (part.out) put(POST.x - 1 + z - z0 - (part.out < 0 ? 1 : 0), y + j, POST.z + (part.out > 0 ? x + i - POST.x : POST.x - 1 - x - i), n, ink);
        else put(x + i, y + j, z, n, ink);
      }
    }
};

/** cubes from the middle of a round thing to its edge, for it to be a wide one */
const WIDE = 5;

const round = (part: Round, art: Picture, x: number, y: number, n: number, put: Put) => {
  for (let j = 0; j < art.h; j++) {
    const row = Array.from({ length: art.w }, (_, i) => art.at(i, j));
    const [from, to] = [row.findIndex(Boolean), row.findLastIndex(Boolean) + 1];
    if (!to) continue;
    const [middle, r] = [(from + to) / 2, (to - from) / 2];
    // (as many cubes in front of its middle as behind)
    const out = part.round + ((to - from) & 1) / 2;
    const reach = Math.ceil(r);
    for (let i = from; i < to; i++)
      for (let z = Math.floor(out) - reach; z <= out + reach; z++) {
        const [dx, dz] = [i + 0.5 - middle, z + 0.5 - out];
        const far = Math.hypot(dx, dz);
        if (far > r || (part.mouth && j < part.mouth.deep && far < r - 1.6)) continue;
        // (its outline's only on its front, and on a wide one only while it's flat: it would
        // turn round with it)
        const inner = row[Math.min(Math.max(i, from + 1), to - 2)] || row[i];
        put(x + i, y + j, z, n, r > WIDE ? inner : row[i] || inner, inner);
      }
  }
};

const leaf = (part: Leaf, art: Picture, x: number, y: number, n: number, put: Put) => {
  const [foot, tip] = part.leaf;
  for (let j = 0; j < art.h; j++) {
    const z = Math.round(foot + tip * (1 - j / art.h) ** 1.5);
    for (let i = 0; i < art.w; i++) {
      const ink = art.at(i, j);
      if (ink) for (const k of [0, 1]) put(x + i, y + j, z - k, n, ink);
    }
  }
};

/* ── what's on their sides ─────────────────────────────────────────────────── */

const [A, B, C, K] = (["a", "b", "c", "k"] as const).map(no);

/** the ink of a face: the way it's facing is 0 across, 1 down or 2 out, and `to`, 1 or -1 */
function faceOf(all: Cubes, made: readonly Made[], x: number, y: number, z: number, way: number, to: number) {
  const at = all.i(x, y, z);
  const n = all.of[at];
  const { part, z0, deep, y0, h, body, middle } = made[n - 1];
  const j = y - y0;
  const [mouth, out] = isRound(part) ? [part.mouth, part.round] : [undefined, 0];
  if (way === 2) {
    // (what goes toward you shows its end)
    if (!isRound(part) && !isLeaf(part) && part.out) return body;
    if (to > 0) return mouth && j < mouth.deep && z < out ? K : all.front[at];
    // its back, with the light on it from the same way
    const has = (i: number, k: number) => all.of[all.i(i, k, z)] === n;
    return !has(x + 1, y) || !has(x, y - 1) ? A : !has(x - 1, y) || !has(x, y + 1) ? B : body;
  }
  if (way === 1) return to > 0 ? K : mouth && j >= mouth.deep ? no(mouth.floor) : mouth && !j ? A : C;
  if (isRound(part)) return mouth && j < mouth.deep && (x + 0.5 - middle) * to < 0 ? K : all.side[at];
  if (isLeaf(part)) return DIMMED[all.side[at]];
  if (part.out) return all.side[at];
  const side: Side = (to < 0 ? part.left : part.right) ?? (to < 0 ? SIDES.left : SIDES.right);
  const ink = no(side(z - z0, j, deep, h));
  return part.dim ? DIMMED[ink] : ink;
}

/* ── what there is to draw ─────────────────────────────────────────────────── */

/** bytes to a corner: where it is, its colour (no more than a hole, if it isn't solid),
 *  its colour while the desk's flat (which isn't solid if it goes round with the chair's
 *  top), and the pixel of what's lit that shows on it, or -1 */
export const CORNER = 24;
export type Model = Thing & { corners: ArrayBuffer; index: Uint32Array };
/** faces that are joined run over each other by this much, so there's no gap between a
 *  long edge and the short ones along it */
const LAP = 0.01;

/** some faces, being put together */
export function drawing() {
  const [at, bytes, index]: [number[], number[], number[]] = [[], [], []];
  return {
    /** a face: `o` its corner, and `u` and `v` the two ways it goes from there */
    face(o: readonly number[], u: readonly number[], v: readonly number[], own: readonly number[], was: readonly number[], lit: readonly [number, number]) {
      const n = at.length / 5;
      for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
        for (const k of [0, 1, 2]) at.push(o[k] + a * u[k] + b * v[k]);
        at.push(...lit);
        bytes.push(...own, ...was);
      }
      index.push(n, n + 1, n + 2, n, n + 2, n + 3);
    },
    done() {
      const many = at.length / 5;
      const corners = new ArrayBuffer(many * CORNER);
      const see = new DataView(corners);
      for (let n = 0; n < many; n++) {
        for (const k of [0, 1, 2]) see.setFloat32(n * CORNER + k * 4, at[n * 5 + k], true);
        for (let k = 0; k < 8; k++) see.setUint8(n * CORNER + 12 + k, bytes[n * 8 + k]);
        for (const k of [0, 1]) see.setInt16(n * CORNER + 20 + k * 2, at[n * 5 + 3 + k], true);
      }
      return { corners, index: new Uint32Array(index) };
    },
  };
}
/** the outside of a thing. `flat`: the inks there are at a place while the desk's flat */
function outside(all: Cubes, made: readonly Made[], flat: (x: number, y: number) => number, to: ReturnType<typeof drawing>) {
  const { x0, y0, z0, w, h, d, of } = all;
  const [low, size] = [[x0, y0, z0], [w, h, d]];
  /** how far out the nearest cube at a place is */
  const nearest = new Int16Array(w * h).fill(-1);
  for (let i = 0; i < of.length; i++) if (of[i]) nearest[i % (w * h)] = Math.floor(i / (w * h));
  const step = [1, w, w * h];
  for (const way of [0, 1, 2])
    for (const facing of [1, -1]) {
      const [u, v] = [way === 0 ? 2 : 0, way === 1 ? 2 : 1];
      const [wide, tall] = [size[u], size[v]];
      const mask = new Int32Array(wide * tall);
      for (let s = 0; s < size[way]; s++) {
        let any = false;
        const at = [0, 0, 0];
        at[way] = s;
        const edge = s + facing < 0 || s + facing >= size[way];
        for (let q = 0; q < tall; q++)
          for (let p = 0; p < wide; p++) {
            at[u] = p;
            at[v] = q;
            const i = at[0] + at[1] * w + at[2] * w * h;
            mask[q * wide + p] = 0;
            if (!of[i] || (!edge && of[i + facing * step[way]])) continue;
            const [x, y, z] = [at[0] + x0, at[1] + y0, at[2] + z0];
            const own = faceOf(all, made, x, y, z, way, facing);
            const was = way === 2 && facing > 0 && nearest[at[1] * w + at[0]] === at[2] ? flat(x, y) || own : own;
            const { lit, swivels } = made[of[i] - 1].part;
            mask[q * wide + p] = own | (was << 4) | (swivels ? 256 : 0) | (lit ? 512 : 0);
            any = true;
          }
        if (!any) continue;
        for (let q = 0; q < tall; q++)
          for (let p = 0; p < wide; p++) {
            const key = mask[q * wide + p];
            if (!key) continue;
            let [long, high] = [1, 1];
            const lit = key & 512;
            if (!lit) {
              while (p + long < wide && mask[q * wide + p + long] === key) long++;
              for (let same = true; same && q + high < tall; ) {
                for (let k = 0; same && k < long; k++) same = mask[(q + high) * wide + p + k] === key;
                if (same) high++;
              }
            }
            for (let b = 0; b < high; b++) mask.fill(0, (q + b) * wide + p, (q + b) * wide + p + long);
            const [o, a, b] = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
            o[way] = low[way] + s + (facing > 0 ? 1 : 0);
            o[u] = low[u] + p - LAP;
            o[v] = low[v] + q - LAP;
            a[u] = long + LAP * 2;
            b[v] = high + LAP * 2;
            at[u] = p;
            at[v] = q;
            to.face(o, a, b, [...RGB[key & 15], 255], [...RGB[(key >> 4) & 15], key & 256 ? 0 : 255], lit ? [at[0] + x0, at[1] + y0] : [-1, -1]);
          }
      }
    }
}

/** which piece of a thing what's marked on it is on */
const MARKED: Record<string, string> = { bin: "all", speaker: "all", cactus: "trunk" };

function model(thing: Thing, pieces: ReturnType<typeof inksOf>, room: ReturnType<typeof inksOf>): Model {
  const cuts = PIECES[thing.of as keyof typeof PIECES] as Record<string, Cut>;
  const [low, high] = [[Infinity, Infinity, Infinity], [-Infinity, -Infinity, -Infinity]];
  const made: Made[] = thing.parts.map((part) => {
    const cut = cuts[part.of];
    const [[c0, c1], [r0, r1]] = [part.cols ?? [0, cut.w], part.rows ?? [0, cut.h]];
    const reach = Math.ceil((c1 - c0) / 2) + 1;
    const z = isRound(part) ? [part.round - reach, part.round + reach] : isLeaf(part) ? [part.leaf[0] - Math.abs(part.leaf[1]) - 2, part.leaf[0] + Math.abs(part.leaf[1]) + 2] : part.out ? [POST.z - 24, POST.z + 24] : part.z;
    [cut.x + c0, cut.y + r0, z[0]].forEach((v, k) => (low[k] = Math.min(low[k], v)));
    [cut.x + c1, cut.y + r1, z[1]].forEach((v, k) => (high[k] = Math.max(high[k], v)));
    return { part, z0: z[0], deep: z[1] - z[0], y0: cut.y + r0, h: r1 - r0, body: 0, middle: cut.x + (c0 + c1) / 2 };
  });
  const all = cubes(low[0], low[1], low[2], high[0] - low[0], high[1] - low[1], high[2] - low[2]);
  made.forEach((is, k) => {
    const { part } = is;
    const cut = cuts[part.of];
    const [c0, r0] = [part.cols?.[0] ?? 0, part.rows?.[0] ?? 0];
    const whole = pieces(cut);
    // (with what's marked on it)
    const marks = part.of === MARKED[thing.of] ? MARKS[thing.of as keyof typeof MARKS] : null;
    const marked = (x: number, y: number) => no((marks?.rows[y - (marks?.y ?? 0)]?.[x - (marks?.x ?? 0)] ?? ".") as Ink);
    const art: Picture = {
      w: (part.cols?.[1] ?? cut.w) - c0,
      h: is.h,
      at: (x, y) => (x < 0 || y < 0 || x >= art.w || y >= is.h ? 0 : (marks && marked(cut.x + c0 + x, cut.y + r0 + y)) || whole.at(x + c0, y + r0)),
    };
    const many = new Map<number, number>();
    for (let y = 0; y < art.h; y++) for (let x = 0; x < art.w; x++) many.set(art.at(x, y), (many.get(art.at(x, y)) ?? 0) + 1);
    many.delete(0);
    is.body = [...many].sort((a, b) => b[1] - a[1])[0]?.[0] ?? K;
    const at = [cut.x + c0, cut.y + r0, k + 1, all.put] as const;
    if (isRound(part)) round(part, art, ...at);
    else if (isLeaf(part)) leaf(part, art, ...at);
    else slab(part, art, ...at);
  });
  const is: Cut = thing.of === "chair" ? CHAIRS[CHAIRS.length >> 1] : ROOM[thing.of as keyof typeof ROOM];
  const flat = room(is);
  const to = drawing();
  outside(all, made, (x, y) => flat.at(x - is.x, y - is.y), to);
  return { ...thing, ...to.done() };
}

let made: Promise<Model[]> | null = null;
/** all of them, made the first time they're asked for */
export const models = () =>
  (made ??= (async () => {
    const img = new Image();
    img.src = SOLID_SHEET.src;
    const [room] = await Promise.all([roomSheet(), img.decode()]);
    const [pieces, whole] = [inksOf(img), inksOf(room)];
    return THINGS.map((thing) => model(thing, pieces, whole));
  })());
