import type { Drawing, Pen, Pt } from "../hand/pen";

/**
 * What's been doodled in the planner, by hand (`hand/pen.ts`), each in art
 * pixels from its own top left. No React in here, so Node can draw it out.
 */

const FAINT = "rgb(255 255 255 / 0.34)";
const SOFT = "rgb(255 255 255 / 0.6)";
/** highlighter: what's under it shows through */
const LIGHT = "color-mix(in srgb, var(--glow) 55%, transparent)";

/** where a line across an oval at `at` begins and ends */
const across = (at: number, c: number, r: number, other: number, half: number) => {
  const t = Math.sqrt(Math.max(0, 1 - ((at - c) / r) ** 2)) * half;
  return [other - t, other + t] as const;
};

const racket: Drawing = (pen) => {
  const [cx, cy, rx, ry] = [27, 34, 21.5, 28.5];
  // its strings first, as faint as they are
  for (let x = cx - 16; x <= cx + 16.5; x += 4.6) {
    const [a, b] = across(x, cx, rx, cy, ry);
    pen.line([x, a], [x, b], { ink: FAINT, width: 0.42, past: 0.6, shake: 0.8 });
  }
  for (let y = cy - 23; y <= cy + 24; y += 4.8) {
    const [a, b] = across(y, cy, ry, cx, rx);
    pen.line([a, y], [b, y], { ink: FAINT, width: 0.42, past: 0.6, shake: 0.8 });
  }
  pen.oval(cx, cy, rx, ry, { turns: 1.12, from: 1.9 });
  pen.oval(cx, cy + 0.3, 25.6, 32.8, { turns: 1.2, from: 1.2, shake: 1.2 });
  // the throat, down to the handle
  pen.curve([[10, 58.5], [15, 67], [21, 76], [23.4, 86], [23.5, 96]]);
  pen.curve([[44, 58.5], [39, 67], [33, 76], [30.7, 86], [30.4, 96]]);
  pen.curve([[14.6, 61.5], [20, 73.5], [27, 80], [34, 73], [39.5, 61]], { width: 0.5, ink: SOFT });
  // and the grip, wound round
  pen.line([22, 96], [32, 96.4]);
  pen.curve([[22.2, 96], [22, 114], [22, 131]]);
  pen.curve([[31.8, 96], [32, 114], [32.2, 131]]);
  for (let y = 101; y < 131; y += 5.2) pen.line([22, y + 2.6], [32, y - 1.6], { ink: SOFT, width: 0.5 });
  pen.round([[20.6, 131], [27, 130.4], [33.6, 131], [33.4, 135], [27, 135.8], [20.8, 135]], { over: 6 });
  // a bit of tape on the head, scribbled in
  pen.scribble({ x: 44, y: 6, w: 9, h: 22, inside: (x, y) => ringed(x, y, cx, cy, [22.3, 29.3], [25, 32]) }, { gap: 1.7, slope: 0.4, ink: SOFT, width: 0.5 });
};

const ringed = (x: number, y: number, cx: number, cy: number, inner: Pt, outer: Pt) =>
  ((x - cx) / outer[0]) ** 2 + ((y - cy) / outer[1]) ** 2 < 1 && ((x - cx) / inner[0]) ** 2 + ((y - cy) / inner[1]) ** 2 > 1;

const ball: Drawing = (pen) => {
  const [c, r] = [21, 19.5];
  const inside = (x: number, y: number) => Math.hypot(x - c, y - c) < r - 1.5;
  pen.scribble({ x: 1, y: 2, w: 40, h: 40, inside }, { gap: 4.4, slope: 0.7, ink: LIGHT, width: 4.6, shake: 1.6 });
  pen.oval(c, c, r, r, { turns: 1.75, from: 3.4, shake: 0.45 });
  for (const w of [0.6, 0.45]) {
    pen.curve([[24.6, 1.8], [23.4, 11], [17, 18.6], [9, 22.4], [1.8, 23.2]], { width: w, shake: 0.6 });
    pen.curve([[40, 19.4], [32, 20.6], [24.6, 25], [19.8, 32], [18.6, 40.2]], { width: w, shake: 0.6 });
  }
  // the side away from the light
  pen.scribble({ x: 14, y: 14, w: 27, h: 27, inside: (x, y) => Math.hypot(x - c, y - c) < r - 0.8 && Math.hypot(x - c + 6.5, y - c + 6.5) > r + 0.6 }, { gap: 1.9, slope: 1.1, width: 0.5, ink: SOFT });
  // and the fluff on it
  for (const [x, y] of [[9, 11], [13, 8], [28, 13], [33, 12], [12, 30], [8, 27], [27, 33]] as Pt[]) pen.line([x, y], [x + 1.6, y - 1.1], { width: 0.42, ink: SOFT, shake: 0.3 });
};

/** a tennis shoe, side on, its heel at the left */
function shoe(pen: Pen, x: number, y: number) {
  const at = (points: readonly Pt[]) => points.map(([a, b]): Pt => [x + a, y + b]);
  pen.curve(at([[2.2, 15.6], [1.4, 10], [2.6, 5.6], [3, 2.2], [6.4, 4.6], [10, 4.4], [12.6, 1], [15.6, 0.6], [16.6, 3], [20.6, 7], [26, 9.6], [32, 10.8], [36, 13], [36.6, 15.8]]));
  // its sole
  pen.curve(at([[1.4, 15.8], [12, 16.4], [24, 16], [37, 15.6]]));
  pen.curve(at([[1.4, 15.8], [1.6, 19], [8, 20], [22, 19.8], [35, 19.6], [38, 17.8], [36.8, 15.4]]));
  for (let a = 5; a < 35; a += 3.1) pen.line([x + a, y + 18], [x + a + 1.1, y + 19.6], { width: 0.45, ink: SOFT, shake: 0.4, past: 0.3 });
  // laces, and the bow on them
  for (const [a, b] of [[15.6, 4.6], [18.2, 7], [21, 9]]) pen.line([x + a, y + b], [x + a + 3.4, y + b - 2.6], { width: 0.55, past: 0.6, shake: 0.6 });
  pen.curve(at([[16.4, 3], [12.6, -2.4], [9.4, -0.8], [15.8, 2.6], [19.6, -2.6], [22, -0.2], [16.8, 3]]), { width: 0.5 });
  // the toe, the heel, and a line along its side
  pen.curve(at([[28.4, 10.4], [27.4, 13], [28, 15.6]]), { width: 0.5, ink: SOFT });
  pen.curve(at([[2.4, 9.4], [5, 10.4], [6.4, 13], [6.2, 15.6]]), { width: 0.5, ink: SOFT });
  pen.scribble({ x: x + 1.6, y: y + 9.6, w: 5, h: 6, inside: (a, b) => (a - x) * 0.9 < b - y - 5 }, { gap: 1.4, width: 0.45, ink: SOFT });
  pen.curve(at([[10, 14.6], [14, 11], [20, 12.4], [25, 11.4]]), { width: 0.55, shake: 0.6 });
}
const shoes: Drawing = (pen) => {
  shoe(pen, 0, 4);
  shoe(pen, 45, 3.4);
  // on the ground
  pen.line([-3, 24.6], [88, 24.2], { ink: FAINT, width: 0.5, shake: 1.4 });
  pen.scribble({ x: 6, y: 25, w: 78, h: 3 }, { gap: 3.2, slope: 0.5, ink: FAINT, width: 0.42 });
};

/** `span`: from where to where across it's drawn, `y` down */
type Doodle = { w: number; h: number; drawing: Drawing; span: (y: number) => readonly [from: number, to: number] | null };

export const DOODLES: Record<"racket" | "ball" | "shoes", Doodle> = {
  racket: { w: 54, h: 137, drawing: racket, span: (y) => (y < 0 || y > 137 ? null : y < 50 ? across(y, 34, 33, 27, 26) : y < 96 ? [Math.min(22, 5 + (y - 50) * 0.5), Math.max(32, 49 - (y - 50) * 0.5)] : [20, 34]) },
  ball: { w: 42, h: 42, drawing: ball, span: (y) => (y < 0 || y > 42 ? null : across(y, 21, 20.5, 21, 20.5)) },
  shoes: { w: 84, h: 28, drawing: shoes, span: (y) => (y < 0 || y > 28 ? null : [0, 84]) },
};
export type DoodleId = keyof typeof DOODLES;

/** a line under a title, there and back */
export const underline =
  (w: number): Drawing =>
  (pen) => {
    pen.curve([[0, 1.4], [w * 0.4, 0.4], [w * 0.97, 1]], { width: 0.9 });
    pen.curve([[w, 2], [w * 0.5, 2.6], [w * 0.16, 3.8]], { width: 0.75 });
  };
