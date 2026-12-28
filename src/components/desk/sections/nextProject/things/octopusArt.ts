import { Sheet, bar, bent, box, either, limb, oval } from "./kit";

/** The Orchestrator's octopus, holding tools. */

export const OCTOPUS = { w: 128, h: 92, x: 64, y: 37 };

/** its arms on one side, from its middle: where each starts, what bends it, and where
 *  it ends. The first's the one it holds things up in */
const ARMS: readonly (readonly (readonly [number, number])[])[] = [
  [[12, 10], [37, 28], [55, 22], [47, -8]],
  [[3, 17], [2, 53], [8, 66], [17, 42]],
  [[8, 17], [13, 57], [31, 63], [34, 37]],
  [[12, 13], [26, 46], [44, 60], [55, 32]],
];
/** what it has: some mail, and something done */
const TOOLS = [
  ["aaaaaaaaaaaaaaaaa", "akkkkkkkkkkkkkkkm", "aknnnnnnnnnnnnnkm", "aknbnnnnnnnnnbnkm", "aknnbnnnnnnnbnnkm", "aknnnbnnnnnbnnnkm", "aknnnnbnnnbnnnnkm", "aknnnbnbnbnbnnnkm", "aknnbnnnbnnnbnnkm", "aknbnnnnnnnnnbnkm", "aknnnnnnnnnnnnnkm", "akkkkkkkkkkkkkkkm", "ammmmmmmmmmmmmmmm"],
  ["aaaaaaaaaaaaaaaaa", "akkkkkkkkkkkkkkkm", "akkkkkkkkkkkkkkkm", "akkkkkkkkkkkkxxkm", "akkkkkkkkkkkxxxkm", "akkkkkkkkkkxxxkkm", "akxxkkkkkkxxxkkkm", "akxxxkkkkxxxkkkkm", "akkxxxkkxxxkkkkkm", "akkkxxxxxxkkkkkkm", "akkkkxxxxkkkkkkkm", "akkkkkxxkkkkkkkkm", "ammmmmmmmmmmmmmmm"],
] as const;

type Pose = {
  /** its arms, -1 to 1 */
  sway?: number;
  /** which way it's looking, and whether its eyes are shut */
  look?: number;
  shut?: boolean;
  /** how far it's risen off its arms */
  up?: number;
};
export function octopus({ sway = 0, look = 0, shut = false, up = 0 }: Pose = {}, g = new Sheet(OCTOPUS.w, OCTOPUS.h, 6)) {
  const [cx, cy] = [OCTOPUS.x, OCTOPUS.y - up];
  ARMS.forEach((arm, n) => {
    for (const side of [-1, 1]) {
      const push = (k: number) => sway * Math.sin(n * 1.7 + side * 0.8 + k) * (k === 3 ? 3.6 : 1.8);
      const pulls = arm.map(([x, y], k) => [cx + side * x + (n ? push(k) : 0), cy + y + (k ? up : 0) + (n ? 0 : push(k) * 1.2)] as const);
      const points = bent(pulls, 14, (t) => 5 - t * 2.7);
      g.over(limb(points), n < 2 ? "y" : "x", "w", "z");
      // (its suckers, along the inside)
      for (let k = 4; k < 14; k += 2) g.rect(Math.floor(points[k][0]), Math.floor(points[k][1]), 2, 2, "v").set(Math.floor(points[k][0]) + 1, Math.floor(points[k][1]) + 1, "w");
      if (n) continue;
      const [x, y] = [Math.round(points[14][0]) - 8, Math.round(points[14][1]) - 13];
      g.over(box(x, y, 17, 13), "k").put(x, y, TOOLS[side < 0 ? 0 : 1]);
    }
  });
  const head = either(oval(cx, cy - 9, 23, 25), bar(cx - 10, cy + 14, cx + 10, cy + 14, 8));
  g.over(head, "x", "w", "z").tint(head, (i, j) => {
    if (((i + 0.5 - cx + 10) / 5.4) ** 2 + ((j + 0.5 - cy + 21) / 6.4) ** 2 < 1) return "v";
    return i - cx + (j - cy) * 0.6 > 14 ? "y" : undefined;
  });
  for (const [x, y, w] of [[12, -24, 4], [16, -18, 3], [8, -29, 3], [18, -12, 2]]) g.rect(cx + x, cy + y, w, 2, "z");
  for (const side of [-1, 1]) {
    const [x, y] = [cx + side * 10, cy + 5];
    if (shut) g.rect(x - 5, y, 11, 2, "k");
    else {
      g.shape(oval(x + 0.5, y + 0.5, 6.6), "n", "k", "k");
      g.over(box(Math.round(x - 2 + look * 2.4), y - 2, 5, 5), "k", "k", "k").rect(Math.round(x - 2 + look * 2.4), y - 2, 2, 2, "a");
    }
  }
  // (it's pleased with itself)
  return g.rect(cx - 3, cy + 15, 7, 1, "z").set(cx - 4, cy + 14, "z").set(cx + 4, cy + 14, "z");
}
