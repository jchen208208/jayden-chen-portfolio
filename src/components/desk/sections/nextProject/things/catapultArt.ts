import { Sheet, bar, box, chipped, oval, rounded } from "./kit";

/** The Catapult, facing you, with a watermelon in it (as its
 *  simulator throws). */

export const CATAPULT = { w: 112, h: 106, x: 56, axle: 44 };

/** what a melon's in, by how it's lit there (1 at the brightest, down to -1 or so), and
 *  whether that's on one of its stripes */
const TONES = "vwxuyzjq";
export function tone(light: number, stripe: boolean) {
  const down = light > 0.86 ? 0 : light > 0.5 ? 1 : light > 0.05 ? 2 : light > -0.3 ? 4 : light > -0.65 ? 5 : 6;
  return TONES[Math.min(7, down + (stripe ? 4 : 0))];
}
/** it's on its side, tipped a little */
export const TIPPED = { cos: Math.cos(0.4), sin: Math.sin(0.4) };
/** one that's as small as it is in its cup, at (`u`, `v`) of its face, -1 to 1 each */
function melonInk(u: number, v: number) {
  const z = Math.sqrt(Math.max(0, 1 - u * u - v * v));
  const round = Math.atan2(v * TIPPED.cos - u * TIPPED.sin, z) + 0.5;
  return tone(z * 0.62 - u * 0.5 - v * 0.6, Math.sin(round * 7) > 0.1);
}

/** where its cup is, `arm` as it's asked for: from its own top left */
export const cupAt = (arm: number) => ({ x: CATAPULT.x, y: arm < 0 ? 30 + arm * 24 : 30 + arm * 13 });
export const MELON = 11;

/** `arm`: 0 at rest, up to 1 wound right back (it goes away from you, and down), and
 *  down to -1 let go, right over the top; `load`: it's got its melon */
export function catapult(arm = 0, load = true, g = new Sheet(CATAPULT.w, CATAPULT.h, 26)) {
  const { x: cx, axle } = CATAPULT;
  const cup = cupAt(arm);
  const back = arm >= 0;
  const wood = ["c", "a", "b"] as const;
  // the back of its frame, further off
  g.over(bar(cx - 25, 90, cx - 17, axle + 4, 2.4), "e", "b", "k").over(bar(cx + 25, 90, cx + 17, axle + 4, 2.4), "e", "b", "k").over(box(cx - 30, 78, 60, 5), "e", "b", "k");
  // its arm, with what's in it: behind the bar at the top, till it's let go
  const throwing = () => {
    g.over(bar(cx, back ? 70 : axle, cx, cup.y + 12, 3, 2.6), ...wood);
    for (const y of [52, 58, 64]) if (back && y > cup.y + 16) g.rect(cx - 3, y, 7, 2, "m");
    if (load) g.over(oval(cx, cup.y, MELON), "x", "v", "y").tint(oval(cx, cup.y, MELON), (i, j) => melonInk((i + 0.5 - cx) / MELON, (j + 0.5 - cup.y) / MELON));
    const bowl = oval(cx, cup.y + 4, 14, 10);
    g.over(Object.assign((i: number, j: number) => bowl(i, j) && j >= cup.y + 5, { area: bowl.area }), "c", "a", "b").rect(cx - 14, cup.y + 4, 28, 2, "a").rect(cx - 13, cup.y + 6, 26, 1, "k");
  };
  if (back) throwing();
  // what it's weighed down with
  const low = 62 - Math.max(0, arm) * 7;
  g.over(bar(cx - 6, axle, cx - 6, low, 1.2), "m", "a", "b").over(bar(cx + 6, axle, cx + 6, low, 1.2), "m", "a", "b");
  g.over(chipped(cx - 14, low, 28, 19, 2), "e", "a", "b").rect(cx - 12, low + 6, 24, 1, "k").rect(cx - 12, low + 12, 24, 1, "k");
  for (const x of [cx - 11, cx + 9]) g.rect(x, low + 3, 2, 2, "m").rect(x, low + 15, 2, 2, "m");
  // the front of its frame: two legs either side, and the bar its arm turns on
  for (const side of [-1, 1]) {
    g.over(bar(cx + side * 24, axle - 2, cx + side * 36, 92, 3.4), ...wood).over(bar(cx + side * 27, 70, cx + side * 20, axle + 8, 1.8), "b", "m", "c");
    for (const y of [62, 80]) g.rect(cx + side * (24 + ((y - axle + 2) / 48) * 12) - 1, y, 2, 2, "m");
  }
  g.over(rounded(cx - 33, axle - 4, 66, 9, 3), ...wood);
  // (rope, wound round it)
  for (const x of [cx - 14, cx + 6]) for (let n = 0; n < 4; n++) g.rect(x + n * 2, axle - 4, 1, 9, "a").rect(x + n * 2 + 1, axle - 4, 1, 9, "b");
  for (const x of [cx - 29, cx + 26]) g.over(oval(x + 1.5, axle + 0.5, 2.4), "m", "a", "k");
  if (!back) throwing();
  // what it's all on, and its wheels, end on
  g.over(box(cx - 44, 88, 88, 9), ...wood).rect(cx - 40, 92, 80, 1, "k");
  for (const side of [-1, 1]) {
    const x = cx + side * 46;
    g.over(rounded(x - 7, 73, 14, 33, 5), "e", "a", "b").rect(x - 2, 75, 1, 29, "k").rect(x + 2, 75, 1, 29, "k");
    for (let y = 77; y < 104; y += 5) g.rect(x - 6, y, 3, 1, "b").rect(x + 4, y, 2, 1, "b");
    g.over(oval(x + side * 2, 90, 4), "m", "a", "b").rect(x + side * 2 - 1, 89, 2, 2, "k");
  }
  return g;
}
