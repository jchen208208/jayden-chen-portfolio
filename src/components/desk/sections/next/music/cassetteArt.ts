import { share } from "../../passage/stage";
import { Easel, PX, easelOn } from "../easel";
import { spinner } from "./disc";
import type { MusicPlayer } from "./music";

/**
 * A cassette as big as the window. Its tape winds from one reel to the other as
 * it's scrolled, and whichever song it's got to is lit.
 */

const [FROM, TO] = [0.06, 0.96];
export const shownAt = (n: number, many: number) => FROM + ((n + 0.5) * (TO - FROM)) / many;

export const cassette = (parts: { names: readonly HTMLElement[] }) => (stage: HTMLElement): MusicPlayer => {
  const { names } = parts;
  let last: [number, number] = [0, 1];
  /** its box, art px, and how big an art px of the drawing is */
  const place = (w: number, h: number) => {
    const tall = Math.round(Math.min(h * 0.8, w * 0.42));
    const wide = Math.round(tall * 1.57);
    return { x: Math.round((w - wide) / 2), y: Math.round((h - tall) / 2 - 5), wide, tall, k: tall / 240 };
  };
  let shell: Uint32Array | null = null;

  const easel = easelOn(
    stage,
    0,
    (at, p) => {
      const { x, y, wide, tall, k } = place(at.w, at.h);
      at.paste(shell!);
      const wound = share(p, FROM, TO);
      const mid = { y: y + tall * 0.575 };
      const pane = { l: Math.round(x + wide * 0.25), r: Math.round(x + wide * 0.75), t: Math.round(mid.y - 25 * k), b: Math.round(mid.y + 25 * k) };
      const [least, most] = [17 * k, 55 * k];
      // as much on the one as has come off the other
      const radius = (full: number) => Math.sqrt(least ** 2 + full * (most ** 2 - least ** 2));
      const spokes = (side: number, full: number) => {
        const cx = x + wide * (side < 0 ? 0.335 : 0.665);
        const r = radius(full);
        const hub = 13 * k;
        // how far round it's gone: a turn takes more tape the more there's on it
        const angle = ((most - r) / 1.7) * (side < 0 ? -1 : 1) * -1 + spin.gone * Math.PI * 2;
        at.shape(Math.max(pane.l, cx - r - 1), pane.t, Math.min(pane.r, cx + r + 1) - Math.max(pane.l, cx - r - 1), pane.b - pane.t, (i, j) => {
          const [dx, dy] = [i + 0.5 - cx, j + 0.5 - mid.y];
          const d = Math.hypot(dx, dy);
          if (d > r) return;
          if (d > hub + 3) return d > r - 1.2 ? "y" : Math.floor(d) % 4 === 0 ? "s" : dx + dy < -r * 0.75 && Easel.dots(i, j, 0.5) ? "y" : "z";
          if (d > hub) return dx + dy < 0 ? "a" : "m";
          // six teeth, for what turns it
          const turn = (((Math.atan2(dy, dx) - angle) / (Math.PI / 3)) % 1 + 1) % 1;
          if (d > hub * 0.62 && (turn < 0.2 || turn > 0.8)) return "a";
          return d > hub - 1 ? "b" : "k";
        });
      };
      spokes(-1, 1 - wound);
      spokes(1, wound);
      // the glass over them
      for (let j = pane.t; j < pane.b; j++) for (let i = pane.l; i < pane.r; i++) if ((i + j * 0.8) % 120 > 50 && (i + j * 0.8) % 120 < 62) at.wash(i, j, "a", 0.13);
      at.rect(pane.l, pane.t, pane.r - pane.l, 1, "k").rect(pane.l, pane.t, 1, pane.b - pane.t, "k").rect(pane.l, pane.b - 1, pane.r - pane.l, 1, "b").rect(pane.r - 1, pane.t, 1, pane.b - pane.t, "b");
      // how far along it is, as marked under it
      const marks = 24;
      for (let n = 0; n <= marks; n++) {
        const mx = Math.round(pane.l + ((pane.r - pane.l - 1) * n) / marks);
        at.rect(mx, pane.b + 4 * k, 1, n % 4 ? 3 * k : 5 * k, n / marks <= wound ? "x" : "b");
      }
    },
    (at) => {
      const { w, h } = at;
      const { x, y, wide, tall, k } = place(w, h);
      at.clear();
      const cut = Math.round(5 * k);
      at.shape(x, y, wide, tall, (i, j) => {
        const [dx, dy] = [Math.min(i - x, x + wide - 1 - i), Math.min(j - y, y + tall - 1 - j)];
        if (dx + dy < cut) return;
        if (dx === 0 || dy === 0 || dx + dy === cut) return i - x < wide - 1 && j - y < tall - 1 && (i === x || j === y || i - x + (j - y) < cut * 2) ? "a" : "k";
        return dx < 2 || dy < 2 ? "c" : "e";
      });
      const at_ = (n: number) => Math.round(n * k);
      // what's stuck on it
      const [l, r, t, b] = [x + at_(17), x + wide - at_(17), y + at_(15), y + at_(180)];
      at.rect(l + 2, t, r - l - 4, b - t, "c").rect(l, t + 2, r - l, b - t - 4, "c").rect(l + 2, t, r - l - 4, 1, "b").rect(l + 2, b - 1, r - l - 4, 1, "k");
      // and three stripes of the light across its foot
      ["y", "z", "s"].forEach((ink, n) => at.rect(l, b - at_(19) + n * at_(5), r - l, at_(4), ink));
      // round the glass
      const mid = y + tall * 0.575;
      at.box(x + wide * 0.25 - 4, mid - 25 * k - 4, wide * 0.5 + 8, 50 * k + 8, "e", "k", "b").rect(x + wide * 0.25, mid - 25 * k, wide * 0.5, 50 * k, "0");
      // the thick part along the bottom, and its holes
      const foot = y + tall;
      at.shape(x + wide * 0.15, foot - at_(44), wide * 0.7, at_(44), (i, j) => {
        const down = (j - foot + at_(44)) / at_(44);
        const half = wide * (0.315 + down * 0.03);
        const d = half - Math.abs(i + 0.5 - x - wide / 2);
        return d > 0 && (down < 0.04 || (d < 1.2 && i < x + wide / 2) ? "a" : d < 1.2 ? "k" : "e");
      });
      const hole = (cx: number, cy: number, size: number) => at.shape(cx - size - 1, cy - size - 1, size * 2 + 3, size * 2 + 3, (i, j) => {
        const d = Math.hypot(i + 0.5 - cx, j + 0.5 - cy);
        return d < size && (d > size - 1.2 ? (i - cx + j - cy < 0 ? "k" : "b") : "0");
      });
      for (const n of [0.27, 0.38, 0.62, 0.73]) hole(x + wide * n, foot - at_(n > 0.3 && n < 0.7 ? 19 : 15), (n > 0.3 && n < 0.7 ? 5 : 7) * k);
      // a screw at each corner
      for (const [sx, sy] of [[8, 8], [-8, 8], [8, -9], [-8, -9]]) {
        const [cx, cy] = [Math.round(sx > 0 ? x + at_(sx) : x + wide + at_(sx)), Math.round(sy > 0 ? y + at_(sy) : y + tall + at_(sy))];
        at.shape(cx - 4, cy - 4, 9, 9, (i, j) => Math.hypot(i - cx, j - cy) < 3.8 && (i - cx === j - cy ? "k" : i - cx + j - cy < 0 ? "a" : "b"));
      }
      shell = at.copy();
    },
  );
  const spin = spinner(() => easel.play(...last));

  return {
    size(w, h) {
      easel.size(w, h);
      const { x, y, wide, tall, k } = place(Math.ceil(w / PX), Math.ceil(h / PX));
      for (const [name, value] of Object.entries({ x: x + 17 * k, y: y + 15 * k, w: wide - 34 * k, h: tall * 0.575 - 45 * k, k })) stage.style.setProperty(`--tape-${name}`, name === "k" ? String(value) : `${value * PX}px`);
    },
    play(p, come) {
      last = [p, come];
      easel.play(p, come);
      const n = Math.min(names.length - 1, Math.floor(share(p, FROM, TO) * names.length));
      names.forEach((name, i) => name.setAttribute("aria-current", String(i === n)));
    },
    playing: (on) => spin.set(on),
    remove() {
      spin.stop();
      easel.remove();
    },
  };
};
