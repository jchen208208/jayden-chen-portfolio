import { onRelight, packed, parse, readInks } from "../sections/passage/stage";
import { DESK_GREYS } from "../pixel/palette";
import { AWAY, EYE, small } from "./camera";
import { EACH, type Gl } from "./gl";
import type { Extra } from "./solid";

/**
 * The wall round the corner: a wide window in it with Toronto outside, at night, a
 * light going on or off here and there. The city's as far off as it is, so it slides
 * along behind the frame as you turn, and stops with a pixel of it to one of the
 * desk's.
 */

/** the window, in art pixels: the columns it's between, from what you end up in front
 *  of, and the rows */
export type Pane = { from: number; to: number; top: number; foot: number };

/** what's out there, the furthest first: how far behind the wall */
const OUT = { far: 2600, core: 1500, near: 620 } as const;
type Where = keyof typeof OUT;
/** each is this wide, and starts this far to the left of what you end up in front of:
 *  you see further along it from round the corner */
const WIDE = 800;
const LEFT = 500;
/** the frame round it, and how many it's divided into */
const FRAME = 4;
const PANES = 5;
/** ms from one light to the next */
const BLINK = 900;
/** how lively: of the windows, how many are lit, and how many you can just see */
const LIT = { far: [0.06, 0.16], core: [0.15, 0.4], near: [0.24, 0.5] } as const;

const SHEET = { w: 1024, h: 512 } as const;

/** the same city every time */
function chance(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Lamp = { x: number; y: number; w: number; h: number; on: boolean };

function drawn(tall: number) {
  const ink: Record<string, number> = Object.fromEntries(Object.entries({ ...DESK_GREYS, 1: "#1b1b20", 2: "#222228", 3: "#2f2f36" }).map(([k, hex]) => [k, packed(parse(hex))]));
  const light = readInks();
  const lights = [packed(light.x), packed(light.y), packed(light.z)];
  const px = new Uint32Array(SHEET.w * SHEET.h);
  const rect = (x0: number, y0: number, w: number, h: number, c: number) => {
    for (let y = Math.max(0, y0); y < y0 + h; y++) for (let x = Math.max(0, x0); x < x0 + w; x++) px[y * SHEET.w + x] = c;
  };
  const lamps: Lamp[] = [];
  const rows = {} as Record<Where, number>;
  const foot = (where: Where) => rows[where] + tall;

  const tower = (where: Where, x: number, w: number, h: number, look: { fill: string; edge: string; dark: string }, any: () => number, step = false) => {
    const base = foot(where);
    rect(x, base - h, w, h, ink[look.fill]);
    rect(x, base - h, 1, h, ink[look.edge]);
    rect(x, base - h, w, 1, ink[look.edge]);
    if (step && w > 8) {
      rect(x + 2, base - h - 3, w - 5, 3, ink[look.fill]);
      rect(x + 2, base - h - 3, 1, 3, ink[look.edge]);
      rect(x + 2, base - h - 3, w - 5, 1, ink[look.edge]);
    }
    const [lit, seen] = LIT[where];
    const each = where === "near" ? { x: 4, y: 5, w: 2, h: 2 } : { x: 3, y: 3, w: 1, h: 1 };
    for (let y = base - h + 3; y < base - 1; y += each.y)
      for (let i = x + 2; i + each.w < x + w; i += each.x) {
        const r = any();
        if (r < lit) {
          rect(i, y, each.w, each.h, lights[r < lit * 0.3 ? 0 : r < lit * 0.7 ? 1 : 2]);
          if (where !== "far") lamps.push({ x: i, y, w: each.w, h: each.h, on: true });
        } else if (r < seen) {
          rect(i, y, each.w, each.h, ink[look.dark]);
          if (where !== "far" && r < seen * 0.6) lamps.push({ x: i, y, w: each.w, h: each.h, on: false });
        }
      }
  };

  // each layer on its own rows, with one to spare between them
  (["far", "core", "near"] as const).forEach((where, i) => (rows[where] = 8 + i * (tall + 2)));
  {
    const any = chance(11);
    // stars, over what's furthest
    for (let i = 0; i < 90; i++) rect(Math.floor(any() * WIDE), rows.far + Math.floor(any() * tall * 0.62), 1, 1, ink[any() < 0.3 ? "b" : "c"]);
    for (let x = -4; x < WIDE; ) {
      const w = 8 + Math.floor(any() * 12);
      tower("far", Math.max(0, x), w, Math.round(tall * (0.2 + any() * 0.3)), { fill: "2", edge: "c", dark: "c" }, any);
      x += w + (any() < 0.3 ? Math.floor(any() * 9) : 0);
    }
  }
  {
    const any = chance(26);
    // the towers of the core, higher toward the middle of it, and the CN Tower to one
    // side of them with room round it
    const cn = LEFT - 74;
    for (let x = 10; x < WIDE - 10; ) {
      const w = 11 + Math.floor(any() * 10);
      const off = (x + w / 2 - LEFT - 34) / 120;
      const high = 0.24 + 0.36 * Math.exp(-off * off) + (any() - 0.5) * 0.2;
      if (x + w < cn - 13 || x > cn + 12) tower("core", x, w, Math.round(tall * Math.max(0.16, high)), { fill: "3", edge: "b", dark: "d" }, any, any() < 0.4);
      x += w + (any() < 0.35 ? 1 + Math.floor(any() * 6) : 0);
    }
    const base = foot("core");
    const up = Math.round(tall * 0.9);
    const at = (share: number) => base - Math.round(up * share);
    const body = (half: number, from: number, to: number) => {
      rect(cn - half, at(to), half * 2 + 1, at(from) - at(to), ink.c);
      rect(cn - half, at(to), 1, at(from) - at(to), ink.a);
      if (half) rect(cn + half, at(to), 1, at(from) - at(to), ink.d);
    };
    body(3, 0, 0.12);
    body(2, 0.12, 0.34);
    body(1, 0.34, 0.8);
    // its mast, and the light on the end of it
    rect(cn, at(1), 1, at(0.78) - at(1), ink.b);
    rect(cn, at(1) - 1, 1, 1, lights[0]);
    // the pod, lit all round, and the small one over it
    const pod = at(0.62);
    rect(cn - 4, pod - 4, 9, 1, ink.b);
    rect(cn - 5, pod - 3, 11, 1, ink.a);
    rect(cn - 5, pod - 2, 11, 1, lights[1]);
    for (let i = -4; i <= 4; i += 2) rect(cn + i, pod - 2, 1, 1, lights[0]);
    rect(cn - 5, pod - 1, 11, 1, ink.b);
    rect(cn - 3, pod, 7, 1, ink.d);
    rect(cn - 2, at(0.8), 5, 2, ink.b);
    // and the dome at its foot
    for (let i = -12; i <= 12; i++) {
      const h = Math.round(Math.sqrt(144 - i * i) * 0.55 + tall * 0.05);
      rect(cn + 20 + i, base - h, 1, h, ink["3"]);
      rect(cn + 20 + i, base - h, 1, 1, ink[i < 4 ? "a" : "b"]);
    }
  }
  {
    // roofs across the road
    const any = chance(5);
    for (let x = 0; x < WIDE; ) {
      const w = 26 + Math.floor(any() * 26);
      const h = Math.round(tall * (0.08 + any() * 0.13));
      tower("near", x, w, h, { fill: "1", edge: "d", dark: "c" }, any);
      const roof = foot("near") - h;
      const kind = any();
      if (kind < 0.3) {
        // a water tank on its legs
        rect(x + 7, roof - 9, 7, 6, ink["1"]);
        rect(x + 7, roof - 9, 7, 1, ink.b);
        rect(x + 7, roof - 9, 1, 6, ink.c);
        rect(x + 9, roof - 11, 3, 2, ink["1"]);
        rect(x + 9, roof - 11, 3, 1, ink.b);
        for (const leg of [7, 10, 13]) rect(x + leg, roof - 3, 1, 3, ink.c);
      } else if (kind < 0.7) {
        rect(x + w - 11, roof - 4, 5, 4, ink["1"]);
        rect(x + w - 11, roof - 4, 5, 1, ink.c);
        rect(x + w - 11, roof - 4, 1, 4, ink.c);
      }
      x += w;
    }
  }
  // one colour each, for the rest
  const letters = ["a", "b", "c", "d", "e", "k", "1"];
  const flat = Object.fromEntries(letters.map((letter, i) => (rect(i * 4, 0, 4, 4, ink[letter]), [letter, { u: i * 4 + 2, v: 2 }])));
  return { px, flat, rows, lamps, lights, off: ink.c };
}

export function cityWindow() {
  let pane: Pane = { from: -200, to: 200, top: 0, foot: 60 };
  let [wall, spot] = [0, 0];
  /** how much of its depth the frame has, and how much there is of the lines the
   *  walls and the floor meet at */
  let [deep, lines] = [1, 0];
  let art: ReturnType<typeof drawn> | null = null;
  let made: { for: Gl; corners: ReturnType<Gl["corners"]>; sheet: ReturnType<Gl["sheet"]> } | null = null;
  const MOST = 1200;
  const fresh = new Float32Array(MOST * EACH);
  let many = 0;
  let blinked = 0;
  const spark = document.createElement("canvas");
  const stop = onRelight(() => (art = made = null));

  const corner = (x: number, y: number, z: number, u: number, v: number) => {
    if (many < MOST) fresh.set([x, y, z, 0, 0, u, v, 1], many++ * EACH);
  };
  type Corner = Parameters<typeof corner>;
  const quad = (a: Corner, b: Corner, c: Corner, d: Corner) => [a, b, c, a, c, d].forEach((at) => corner(...at));
  /** one colour: on the wall, or along it into it */
  const face = (z0: number, z1: number, y0: number, y1: number, x: number, letter: string) => {
    const { u, v } = art!.flat[letter];
    quad([x, y0, z0, u, v], [x, y0, z1, u, v], [x, y1, z1, u, v], [x, y1, z0, u, v]);
  };
  const upright = (z: number, y0: number, y1: number, x0: number, x1: number, letter: string) => {
    const { u, v } = art!.flat[letter];
    quad([x0, y0, z, u, v], [x1, y0, z, u, v], [x1, y1, z, u, v], [x0, y1, z, u, v]);
  };
  const level = (y: number, z0: number, z1: number, x0: number, x1: number, letter: string) => {
    const { u, v } = art!.flat[letter];
    quad([x0, y, z0, u, v], [x0, y, z1, u, v], [x1, y, z1, u, v], [x1, y, z0, u, v]);
  };

  const extra: Extra = {
    draw(gl) {
      const { gl: raw } = gl;
      const { from, to, top, foot } = pane;
      const tall = Math.round(foot - top - FRAME * 2 + 1);
      art ??= drawn(tall);
      if (made?.for !== gl) made = { for: gl, corners: gl.corners(MOST), sheet: gl.sheet(SHEET.w, SHEET.h, new Uint8Array(art.px.buffer)) };
      const { corners, sheet } = made;
      many = 0;
      const parts: number[] = [0];
      const done = () => parts.push(many);

      // the opening
      const [l, r, t, b] = [spot + from + FRAME, spot + to - FRAME, top + FRAME, foot - FRAME + 1];
      face(l, r, t, b, wall, "k");
      done();
      // what's outside, each bigger for being further off
      for (const where of ["far", "core", "near"] as const) {
        const k = (AWAY + OUT[where]) / AWAY;
        const [z0, z1] = [spot - LEFT * k, spot + (WIDE - LEFT) * k];
        const [y0, y1] = [b - tall, b].map((y) => EYE + (y - EYE) * k);
        const x = wall + OUT[where];
        const v = art.rows[where];
        quad([x, y0, z0, 0, v], [x, y0, z1, WIDE, v], [x, y1, z1, WIDE, v + tall], [x, y1, z0, 0, v + tall]);
      }
      done();
      // the frame's own depth, seen in each pane, and past the wall
      const [back, front] = [wall + 7 * deep, wall - 2 * deep];
      const bars = Array.from({ length: PANES - 1 }, (_, i) => Math.round(((i + 1) * (to - from)) / PANES) + spot + from - 1.5);
      const edges = [l, ...bars.flatMap((z) => [z, z + 3]), r];
      for (let i = 0; i < edges.length; i += 2) {
        upright(edges[i], t, b, front, back, "c");
        upright(edges[i + 1], t, b, front, back, "d");
        level(t, edges[i], edges[i + 1], front, back, "k");
        level(b, edges[i], edges[i + 1], front, back, "b");
      }
      done();
      // the frame: pale along the top and the left, like everything else there is
      const [L, R, T, B] = [spot + from, spot + to, top, foot + 1];
      face(L, R, T, T + FRAME, front, "e");
      face(L, R, B - FRAME, B, front, "e");
      face(L, l, T, B, front, "e");
      face(r, R, T, B, front, "e");
      const over = front - 0.05;
      face(L, R - 1, T, T + 1, over, "a");
      face(L, L + 1, T, B, over, "a");
      face(R - 1, R, T + 1, B, over, "b");
      face(l - 1, r + 1, t - 1, t, over, "b");
      face(l - 1, l, t, b, over, "b");
      face(r, r + 1, t, b, over, "a");
      for (const z of bars) {
        face(z, z + 3, t, b, front, "e");
        face(z, z + 1, t, b, over, "a");
        face(z + 2, z + 3, t, b, over, "b");
      }
      upright(L, T, B, front, wall, "b");
      upright(R, T, B, front, wall, "d");
      level(T, L, R, front, wall, "c");
      level(B, L, R, front, wall, "k");
      // the sill, out past it
      const [s0, s1, out] = [L - 4, R + 4, wall - 7 * deep - 0.1];
      face(s0, s1, B - 3, B, out, "c");
      face(s0, s1, B - 3, B - 2, out - 0.05, "a");
      face(s0, s1, B - 1, B, out - 0.05, "d");
      level(B - 3, s0, s1, out, wall, "b");
      level(B, s0, s1, out, wall, "k");
      upright(s0, B - 3, B, out, wall, "b");
      upright(s1, B - 3, B, out, wall, "d");
      done();
      // where the walls meet the floor, and each other
      const { u, v } = art.flat.c;
      const [floor, thick] = [165, small(0)];
      quad([200, floor, 0, u, v], [wall, floor, 0, u, v], [wall, floor + thick, 0, u, v], [200, floor + thick, 0, u, v]);
      face(0, spot + 900, floor, floor + thick, wall, "c");
      quad([wall - 0.6, -400, 0, u, v], [wall + 0.6, -400, 0, u, v], [wall + 0.6, floor, 0, u, v], [wall - 0.6, floor, 0, u, v]);
      done();

      corners.fill(fresh, many);
      sheet.use();
      const draw = (i: number) => corners.draw(parts[i], parts[i + 1] - parts[i]);
      raw.enable(raw.STENCIL_TEST);
      raw.disable(raw.DEPTH_TEST);
      raw.enable(raw.BLEND);
      raw.stencilFunc(raw.ALWAYS, 1, 1);
      raw.stencilOp(raw.KEEP, raw.KEEP, raw.REPLACE);
      draw(0);
      raw.stencilFunc(raw.EQUAL, 1, 1);
      raw.stencilOp(raw.KEEP, raw.KEEP, raw.KEEP);
      draw(1);
      raw.enable(raw.DEPTH_TEST);
      if (deep > 0.01) draw(2);
      raw.disable(raw.STENCIL_TEST);
      draw(3);
      if (lines > 0) {
        gl.shows(lines);
        raw.depthMask(false);
        draw(4);
        raw.depthMask(true);
        gl.shows(1);
      }
      raw.disable(raw.BLEND);
    },
    /** a light goes on, or off */
    moves(now) {
      if (!art || !made || now - blinked < BLINK) return false;
      blinked = now;
      const lamp = art.lamps[Math.floor(Math.random() * art.lamps.length)];
      const lit = art.lamps.filter(({ on }) => on).length;
      // (about as many of each as there were)
      if (!lamp || (lamp.on ? lit < art.lamps.length * 0.3 : lit > art.lamps.length * 0.5)) return false;
      lamp.on = !lamp.on;
      [spark.width, spark.height] = [lamp.w, lamp.h];
      const ctx = spark.getContext("2d")!;
      const colour = lamp.on ? art.lights[Math.floor(Math.random() * 3)] : art.off;
      ctx.putImageData(new ImageData(new Uint8ClampedArray(new Uint32Array(lamp.w * lamp.h).fill(colour).buffer), lamp.w, lamp.h), 0, 0);
      made.sheet.paint(lamp.x, lamp.y, spark);
      return true;
    },
  };
  return {
    extra,
    /** where the wall is, where along it you end up, and the window in it */
    hang(at: number, along: number, is: Pane) {
      const was = pane;
      [wall, spot, pane] = [at, along, is];
      if (Math.round(is.foot - is.top) !== Math.round(was.foot - was.top)) art = made = null;
    },
    is(much: { deep: number; lines: number }) {
      ({ deep, lines } = much);
    },
    remove: stop,
  };
}
