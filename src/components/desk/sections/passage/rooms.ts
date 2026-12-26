import { Grid } from "../../pixel/grid";
import type { Paint } from "./stage";

/**
 * Where the awards are (`Room.tsx`): a wall behind their shelf and a floor
 * under it, drawn to the window in art pixels, so it's the desk's pixel
 * whatever the window's size. Far darker than anything in front of it: the
 * shelf stands out from it, and the words read as they do on black.
 */

/** the window in art pixels, and where the awards are in it */
export type Plan = {
  w: number;
  h: number;
  /** how far past the window's edges the room's drawn, for when it moves */
  spare: number;
  /** the shelf's ends, and the bottom of the last label */
  left: number;
  right: number;
  foot: number;
};

/** a picture given by each pixel's ink, painted a run at a time */
function each(paint: Paint, [left, top, right, bottom]: readonly number[], ink: (x: number, y: number) => string) {
  for (let y = top; y < bottom; y++) {
    let from = left;
    let was = ink(left, y);
    for (let x = left + 1; x <= right; x++) {
      const now = x < right ? ink(x, y) : "";
      if (now === was) continue;
      paint(from, y, x - from, 1, was);
      from = x;
      was = now;
    }
  }
}

/** where the floor starts: clear of the last label, and never less than a
 *  strip of it */
const floorAt = ({ h, foot }: Plan) => Math.max(Math.min(h - 26, Math.round(h * 0.9)), Math.min(h - 12, foot + 26));

/** how much of the light falls on what's in one beam, and in two */
export const BEAM = [0, 0.1, 0.17];

/** a lamp on its bar, aimed down to the right: `s` for the light's own shades */
function lamp() {
  const g = new Grid(27, 32);
  const turn = (x: number, y: number) => {
    const [a, b] = [x - 12, y - 14];
    const [c, s] = [Math.cos(-0.52), Math.sin(-0.52)];
    return [a * c - b * s, a * s + b * c] as const;
  };
  // the yoke it swings in, and the clamp on the bar
  g.box(9, 0, 7, 6, "e");
  g.rect(12, 6, 2, 6, "b");
  // the barrel, flaring to its front
  g.shape((x, y) => {
    const [a, b] = turn(x, y);
    return b >= -9 && b <= 7 && Math.abs(a) <= 5.5 + (b + 9) * 0.12;
  }, "e");
  g.shape((x, y) => {
    const [a, b] = turn(x, y);
    return b >= -1 && b <= 0.6 && Math.abs(a) <= 6;
  }, "k", "b", "k");
  g.shape((x, y) => {
    const [a, b] = turn(x, y);
    return b > 7 && b <= 10 && Math.abs(a) <= 8.6;
  }, "c");
  g.shape((x, y) => {
    const [a, b] = turn(x, y);
    return b > 10 && b <= 12 && Math.abs(a) <= 7.4;
  }, "v", "n", "x");
  return g.rows();
}

/** a stage: a drawn curtain, boards running away from you, and a lamp up at
 *  either side with its beam across the shelf */
export function drawStage(paint: Paint, plan: Plan) {
  const { w, h, spare, left, right } = plan;
  const floor = floorAt(plan);
  const mid = (left + right) / 2;
  const span = right - left;

  const LAMP = { x: Math.round(Math.max(18, left + span * 0.1)), y: 24 };
  /** which beams a point's in: each starts at its lamp and widens down to
   *  the floor, its edges in steps */
  const reach = floor + (h - floor) * 0.45;
  const beams = [1, -1].map((side) => {
    const from = side > 0 ? LAMP.x + 4 : w - 5 - LAMP.x;
    const to = mid + side * span * 0.16;
    return (x: number, y: number) => {
      if (y < LAMP.y) return false;
      const step = Math.floor((y - LAMP.y) / 4) * 4;
      const t = step / (reach - LAMP.y);
      const half = 5 + t * span * 0.33;
      const at = from + (to - from) * t;
      if (y < floor) return Math.abs(x - at) <= half;
      // on the boards it's a pool
      return ((x - to) / (span * 0.35)) ** 2 + ((y - reach) / (reach - floor + 2)) ** 2 <= 1;
    };
  });
  const light = (x: number, y: number) => (beams[0](x, y) ? 1 : 0) + (beams[1](x, y) ? 1 : 0);
  const lit = (tone: string, x: number, y: number) => {
    const l = light(x, y);
    return l ? `${tone}+${l}` : tone;
  };

  // the curtain: folds of a few widths, each lit down its left
  const FOLDS = [13, 17, 11, 19, 15];
  const fold: string[] = [];
  for (let i = 0; fold.length < w + spare * 2; i++) {
    const deep = FOLDS[i % FOLDS.length];
    for (let x = 0; x < deep; x++) fold.push(x === 0 ? "0" : x < 3 ? "3" : x < deep * 0.55 ? "2" : x < deep - 2 ? "1" : "0");
  }
  each(paint, [-spare, -spare, w + spare, floor], (x, y) => lit(fold[x + spare], x, y));

  // the boards run away to a point behind the curtain
  const far = floor - (h - floor) * 1.5;
  each(
    paint,
    [-spare, floor, w + spare, h + spare],
    (x, y) => {
      if (y === floor) return lit("4", x, y);
      const across = ((x - w / 2) / (y - far)) * (h - far);
      const board = Math.floor(across / 46);
      const seam = Math.floor((((x - 1 - w / 2) / (y - far)) * (h - far)) / 46) !== board;
      return lit(seam ? "0" : board % 2 ? "2" : "3", x, y);
    },
  );

  // the bar, and the lamps on it
  paint(-spare, 6, w + spare * 2, 1, "b");
  paint(-spare, 7, w + spare * 2, 3, "e");
  paint(-spare, 10, w + spare * 2, 1, "k");
  const rows = lamp();
  for (const side of [1, -1]) {
    rows.forEach((row, y) =>
      [...row].forEach((ink, x) => {
        if (ink === ".") return;
        const at = side > 0 ? LAMP.x + 12 - x : w - 1 - (LAMP.x + 12 - x);
        paint(at, 4 + y, 1, 1, ink);
      }),
    );
  }
}
