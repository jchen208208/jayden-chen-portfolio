import { mulberry32 } from "@/lib/svg";
import type { Player } from "../../scroll/Pinned";
import { easeInOut, share } from "../../passage/stage";
import { Easel, PX, easelOn } from "../easel";

/**
 * A plane's window. Its shade goes up on a bank of cloud, and that parts on one
 * place after another, closing over each to change it for the next.
 */

const SHADE = [0.03, 0.15] as const;
/** when the clouds first part, and how much of each place's turn they take to
 *  close again, and to open */
const [FROM, TO] = [0.14, 0.97];
const [OPENS, SHUTS] = [0.34, 0.3];

export const shownAt = (n: number, many: number) => FROM + ((n + 0.52) * (TO - FROM)) / many;

/** the clouds: a heap of puffs, the lowest in front, each going off to its own
 *  side as they part. `x` and `y`: shares of the window from its middle */
const PUFFS = (() => {
  const rnd = mulberry32(17);
  const [rows, across] = [7, 6];
  return Array.from({ length: rows * across }, (_, k) => {
    const [row, col] = [Math.floor(k / across), k % across];
    const x = ((col + (row % 2) * 0.5) / (across - 0.5) - 0.5) * 2.3 + (rnd() - 0.5) * 0.2;
    const y = (row / (rows - 1) - 0.5) * 2.1 + (rnd() - 0.5) * 0.14;
    const far = 1.1 + rnd() * 0.5;
    // a big one, and little ones round its top
    const r = 0.3 + rnd() * 0.12;
    const lumps = [0, 1, 2, 3].map((n) => ({ a: -2.75 + n * 0.78 + (rnd() - 0.5) * 0.4, r: r * (0.42 + rnd() * 0.22) }));
    return [...lumps.map((lump) => ({ x: x + Math.cos(lump.a) * r * 0.85, y: y + Math.sin(lump.a) * r * 0.85, r: lump.r })), { x, y, r }].map((puff) => ({ ...puff, side: Math.sign(x) || 1, far, row }));
  }).flat();
})();

export const planeWindow = (parts: { photos: readonly HTMLElement[]; names: readonly HTMLElement[]; plane: HTMLElement }) => (stage: HTMLElement): Player => {
  const { photos, names, plane } = parts;
  const many = photos.length;
  /** the window: its middle, and how far it goes each way */
  const size = (w: number, h: number) => {
    const b = Math.round(Math.min(h * 0.37, w * 0.3));
    return { x: Math.round(w / 2), y: Math.round(h * 0.47), a: Math.round(Math.min(b * 1.2, w * 0.25)), b };
  };
  let wall: Uint32Array | null = null;
  /** how far in from the window's edge each pixel is, a share: 1 on it */
  let far = new Float32Array(0);

  const easel = easelOn(
    stage,
    2,
    (at, p) => {
      const { w, h } = at;
      const { x, y, a, b } = size(w, h);
      at.paste(wall!);
      const turn = share(p, FROM, TO) * many;
      const n = Math.min(many - 1, Math.floor(turn));
      const t = turn - n;
      // how far the clouds are across it: 1's right over it
      const shut = n === 0 && t < OPENS ? 1 - easeInOut(t / OPENS) : t < OPENS / 2 ? 1 - easeInOut(0.5 + t / OPENS) : n < many - 1 && t > 1 - SHUTS ? easeInOut((t - 1 + SHUTS) / SHUTS) : 0;
      const over = n === 0 ? shut : t < OPENS ? 1 - easeInOut(t / OPENS) : shut;
      const shade = Math.round(y - b - 2 + (b * 2 + 4) * (1 - easeInOut(share(p, ...SHADE))));
      const glass = (i: number, j: number) => i >= 0 && j >= 0 && i < w && j < h && far[j * w + i] <= 0.955;
      // the wing: it narrows to its tip, which is turned up
      const [root, tip] = [x + a, x + a * 0.2];
      at.shape(tip - 4, y, root - tip + 4, b, (i, j) => {
        if (!glass(i, j)) return;
        const u = (root - i) / (root - tip);
        const [top, foot] = [y + b * (0.6 + 0.08 * u), y + b * (0.9 - 0.18 * u)];
        if (u > 0.95 && j < foot && j > top - (u - 0.95) * b * 3.4) return u > 1.02 ? "x" : "y";
        if (u > 1 || j < top || j > foot) return;
        const down = (j - top) / (foot - top);
        return j < top + 1.5 ? "a" : j > foot - 1.5 ? "k" : down > 0.7 && down < 0.7 + 1.6 / (foot - top) ? "c" : (u * 5) % 1 < 0.03 && down < 0.7 ? "b" : down > 0.7 ? "b" : "m";
      });
      if (over > 0) {
        if (over > 0.97) at.shape(x - a, y - b, a * 2, b * 2, (i, j) => glass(i, j) && "m");
        for (const { x: px, y: py, r, side, far: out, row } of PUFFS) {
          // (they never stop drifting, as it's scrolled)
          const cx = x + (px + side * (1 - over) * out + Math.sin(p * 9 + row) * 0.03) * a;
          const [cy, size_] = [y + py * b, r * a];
          if (Math.abs(cx - x) > a + size_) continue;
          at.shape(cx - size_, cy - size_, size_ * 2 + 1, size_ * 2 + 1, (i, j) => {
            const [dx, dy] = [(i + 0.5 - cx) / size_, (j + 0.5 - cy) / size_];
            const d = Math.hypot(dx, dy);
            if (d > 1 || !glass(i, j)) return;
            // lit from the upper left
            const light = -dx * 0.45 - dy * 0.85;
            if (d > 1 - 1.4 / size_ && light > 0.72) return "n";
            const tone = 0.55 + light * 0.62;
            return Easel.dots(i, j, tone * 1.5 - 0.5) ? (Easel.dots(i, j, tone * 1.6 - 1.15) ? "n" : "a") : Easel.dots(i + 1, j + 2, tone * 2.2) ? "m" : "b";
          });
        }
      }
      // the shade, and the rim's shadow on the glass
      at.shape(x - a, y - b, a * 2, b * 2, (i, j) => {
        const d = far[j * w + i];
        if (d > 1) return;
        if (d > 0.955) return "k";
        if (j >= shade) return;
        const up = shade - j;
        return up < 2 ? "k" : up < 4 ? "a" : up > 9 && up < 13 && Math.abs(i - x) < 16 ? (up === 12 ? "a" : up === 10 ? "k" : "b") : j % 9 === 0 ? "c" : "e";
      });
      photos.forEach((photo, i) => {
        // (it's swapped for the next while there's nothing to be seen of it)
        photo.style.visibility = i === n ? "" : "hidden";
        photo.toggleAttribute("data-seen", i === n && over < 0.45);
        names[i].setAttribute("aria-current", String(i === n && p > FROM));
      });
      const row = names[0].offsetHeight;
      const along = Math.min(many - 1, Math.max(0, turn - 0.5));
      plane.style.transform = `translateY(${(along * (names[1].offsetTop - names[0].offsetTop) + row / 2).toFixed(1)}px)`;
    },
    (at) => {
      const { w, h } = at;
      const { x, y, a, b } = size(w, h);
      far = new Float32Array(w * h);
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) far[j * w + i] = (Math.abs((i + 0.5 - x) / a) ** 3.4 + Math.abs((j + 0.5 - y) / b) ** 3.4) ** (1 / 3.4);
      at.clear().rect(0, 0, w, h, "e");
      // the wall's panels, either side of it
      const seam = Math.round(a * 1.26);
      for (const s of [x - seam, x + seam]) at.rect(s, 0, 1, h, "k").rect(s + 1, 0, 1, h, "c");
      at.rect(0, h - 26, w, 1, "k").rect(0, h - 25, w, 1, "b").rect(0, h - 24, w, 24, "e");
      // the frame round it: up out of the wall, and in again to the glass
      const edge = 13 / b;
      at.shape(0, 0, w, h, (i, j) => {
        const d = far[j * w + i];
        if (d > 1 + edge * 1.35) return;
        const lit = (i - x) / a + (j - y) / b;
        const up = lit < 0;
        if (d > 1 + edge * 1.25) return lit < -0.4 ? "a" : lit < 0.4 ? "b" : "k";
        if (d > 1 + edge * 0.95) return up ? "b" : "c";
        if (d > 1 + edge * 0.2) return Easel.dots(i, j, up ? 0.1 : 0.4) ? "c" : "d";
        return up ? "k" : "b";
      });
      // and through it, nothing
      wall = at.copy();
      for (let k = 0; k < wall.length; k++) if (far[k] <= 1) wall[k] = 0;
    },
  );

  return {
    size(w, h) {
      easel.size(w, h);
      const at = size(Math.ceil(w / PX), Math.ceil(h / PX));
      for (const [name, value] of Object.entries({ x: at.x - at.a, y: at.y - at.b, w: at.a * 2, h: at.b * 2, side: at.x - Math.round(at.a * 1.26) })) stage.style.setProperty(`--glass-${name}`, `${value * PX}px`);
    },
    play: easel.play,
    remove: easel.remove,
  };
};
