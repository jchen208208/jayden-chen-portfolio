import type { Player } from "../../scroll/Pinned";
import { clamp, easeInOut, share } from "../../passage/stage";
import { Easel, PX, easelOn } from "../easel";
import { bun } from "./bun";

/**
 * An oven as big as the window. Its door shuts on a tray of pineapple buns, the
 * timer runs down, they rise and brown, and out they come, with what else I've
 * made behind them (`Oven.tsx`).
 */

/** the stretch of the way each part of it takes */
const SHUT = [0.02, 0.13] as const;
const SET = [0.12, 0.19] as const;
const BAKE = [0.19, 0.6] as const;
const DONE = [0.6, 0.655] as const;
const OPEN = [0.655, 0.74] as const;
const OUT = [0.71, 0.85] as const;
/** the photos, one after another, and the last thing: what they say */
const UP = [0.8, 0.93] as const;
const SAID = [0.92, 0.97] as const;

/** the oven's front, art px: the panel along its top, and round its window */
const PANEL = 46;
const SIDE = 26;
const FOOT = 16;
/** its door's own edge round the glass */
const EDGE = { top: 26, side: 20, bottom: 18 };
const MINUTES = 15;

const many = 5;
/** how many steps of warmth it's painted in beforehand */
const WARMTHS = 6;

export const oven = (parts: { clock: HTMLElement; said: HTMLElement; photos: readonly HTMLElement[] }) => (stage: HTMLElement): Player => {
  let inside: Uint32Array[] = [];
  let front: Uint32Array | null = null;

  /** what's behind the door: its back wall, its racks and its element */
  const cavity = (easel: Easel, warm: number) => {
    const { w, h } = easel;
    const [l, r, t, b] = [SIDE, w - SIDE, PANEL + 4, h - FOOT];
    easel.rect(0, PANEL, w, h - PANEL, "e").rect(l, t, r - l, b - t, "k");
    easel.rect(l, t, r - l, 2, "0").rect(l, t, 2, b - t, "0");
    // its back wall, ribbed, and the sides that go back to it
    const back = { l: l + 22, r: r - 22, t: t + 12, b: b - 24 };
    easel.rect(back.l, back.t, back.r - back.l, back.b - back.t, "2");
    for (let x = back.l + 8; x < back.r - 4; x += 12) easel.rect(x, back.t + 4, 1, back.b - back.t - 8, "3");
    easel.rect(back.l, back.t, back.r - back.l, 1, "c").rect(back.l, back.t, 1, back.b - back.t, "c").rect(back.r - 1, back.t, 1, back.b - back.t, "0");
    // the warmth in it, from the element up
    if (warm > 0)
      easel.shape(l, t, r - l, b - t, (i, j) => {
        const up = (b - j) / (b - t);
        const mid = 1 - Math.abs(i - w / 2) / (w * 0.62);
        const much = warm * mid * (0.72 - up * 0.62);
        return Easel.dots(i, j, much * 0.9) ? (Easel.dots(i, j, much * 0.4) ? "z" : "s") : Easel.dots(i + 2, j + 1, much * 1.6) && "s";
      });
    // the racks: the one it's on, and an empty one over it
    for (const y of [rackAt(h), t + 14]) {
      easel.rect(l + 2, y, r - l - 4, 2, warm > 0.5 ? "m" : "b").rect(l + 2, y + 2, r - l - 4, 1, "k");
      for (let x = l + 12; x < r - 8; x += 13) easel.rect(x, y - 2, 2, 2, "c");
    }
    // and the element, along the bottom
    const y = b - 10;
    for (let x = back.l; x < back.r; x++) {
      const at = y + Math.round(Math.sin((x - back.l) / 5.5) * 2.4);
      easel.rect(x, at, 1, 3, warm > 0.7 ? "v" : warm > 0.35 ? "x" : warm > 0 ? "y" : "b");
      if (warm > 0.35 && x % 2) easel.set(x, at + 1, "n");
    }
    // the lamp's on
    easel.rect(back.r - 26, back.t + 5, 16, 4, "v").rect(back.r - 24, back.t + 9, 12, 1, "x");
  };

  /** the front it's all in, round the door, and the panel over that */
  const panel = (easel: Easel) => {
    const { w } = easel;
    easel.box(0, 0, w, PANEL, "e", "b", "k").rect(0, PANEL - 5, w, 1, "c").rect(0, PANEL - 1, w, 1, "k");
    easel.rect(0, PANEL - 4, w, 3, "k");
    // the plate its name's on
    easel.box(w / 2 - 62, 9, 124, 25, "k", "c", "b");
    // what the timer's shown on
    easel.box(clockAt(w), 11, 46, 21, "s", "k", "c");
  };

  const rackAt = (h: number) => Math.round(PANEL + (h - FOOT - PANEL) * 0.66);
  /** (well clear of the plate, and its knob's between them) */
  const clockAt = (w: number) => w - Math.min(128, Math.round(w * 0.24));

  /** a knob, its mark `turn` round from straight up */
  const knob = (easel: Easel, x: number, y: number, r: number, turn: number, lit: boolean) => {
    easel.shape(x - r - 1, y - r - 1, r * 2 + 3, r * 2 + 3, (i, j) => {
      const [dx, dy] = [i - x, j - y];
      const d = Math.hypot(dx, dy);
      if (d > r + 0.4) return;
      if (d > r - 0.9) return dx + dy < 0 ? "a" : "b";
      return d > r - 2.2 ? "c" : "e";
    });
    for (let k = r * 0.25; k < r - 1; k += 0.5) easel.rect(Math.round(x + Math.sin(turn) * k), Math.round(y - Math.cos(turn) * k), 1, 1, lit ? "x" : "a");
  };

  /** its door, `shut` 0 to 1: hinged along its foot, so the further down it is the
   *  shorter it looks */
  const door = (easel: Easel, shut: number, warm: number) => {
    const { w, h } = easel;
    const [l, r, foot] = [SIDE - 10, w - SIDE + 10, h - FOOT + 4];
    const full = foot - PANEL - 3;
    const tall = Math.max(7, full * Math.sin((shut * Math.PI) / 2));
    const top = foot - tall;
    const glass = { l: l + EDGE.side, r: r - EDGE.side, t: EDGE.top, b: full - EDGE.bottom };
    const flat = shut < 0.03;
    for (let j = Math.floor(top); j < foot; j++) {
      const v = ((j - top) / tall) * full;
      const seen = !flat && v > glass.t && v < glass.b;
      if (!seen) easel.rect(l, j, r - l, 1, "e");
      else {
        easel.rect(l, j, EDGE.side, 1, "e").rect(r - EDGE.side, j, EDGE.side, 1, "e");
        // the glass: what's behind it, with the room a little in it
        for (let i = glass.l; i < glass.r; i++) {
          const slant = (i + v * 0.7) % 190;
          if ((slant > 24 && slant < 46) || (slant > 52 && slant < 58)) easel.wash(i, j, "a", 0.07);
          else if (warm < 0.2) easel.wash(i, j, "k", 0.25);
        }
        easel.set(glass.l, j, "k").set(glass.l + 1, j, "0").set(glass.r - 1, j, "b");
      }
    }
    if (flat) return void easel.box(l, top, r - l, tall, "e", "a", "k");
    const line = (v: number) => Math.round(top + (v / full) * tall);
    easel.rect(l, line(0), r - l, 1, "a").rect(l, Math.floor(top), 1, tall, "b").rect(r - 1, Math.floor(top), 1, tall, "k").rect(l, foot - 1, r - l, 1, "k");
    easel.rect(glass.l, line(glass.t), glass.r - glass.l, 1, "k").rect(glass.l, line(glass.b), glass.r - glass.l, 1, "b");
    // its handle
    const [ht, hb] = [line(9), Math.max(line(9) + 2, line(15))];
    easel.rect(l + 40, ht + 2, 8, hb - ht + 1, "k").rect(r - 48, ht + 2, 8, hb - ht + 1, "k");
    easel.box(l + 32, ht, r - l - 64, hb - ht, "b", "a", "c").rect(l + 34, hb, r - l - 68, 2, "k");
  };

  /** the tray with the buns on it, `near` 0 (in there) to 1 (out here, below the
   *  window's edge) */
  const tray = (easel: Easel, near: number, risen: number, brown: number) => {
    const { w, h } = easel;
    const size = 1 + near * 0.75;
    const y = rackAt(h) - 3 + near * (h + 26 - rackAt(h));
    const r = Math.min(30, (w - SIDE * 2 - 100) / many / 2 - 3) * size;
    const gap = r * 2 + 5 * size;
    for (let n = 0; n < many; n++) {
      // (they don't all rise as one)
      const late = [0.1, 0, 0.06, 0.14, 0.03][n];
      bun(easel, w / 2 + (n - (many - 1) / 2) * gap, y, r, share(risen, late, 0.86 + late), share(brown, late, 0.86 + late));
    }
    const half = (gap * many) / 2 + 12 * size;
    easel.box(w / 2 - half, y, half * 2, 5 * size, "b", "a", "c");
    easel.rect(w / 2 - half - 3 * size, y - 2 * size, half * 2 + 6 * size, 2 * size, "m").rect(w / 2 - half, y + 5 * size, half * 2, 1, "k");
  };

  /** steam off them, going up as it's scrolled */
  const steam = (easel: Easel, t: number, foot: number) => {
    if (t <= 0 || t >= 1) return;
    const { w, h } = easel;
    for (let n = 0; n < 11; n++) {
      const late = ((n * 7) % 11) / 22;
      const k = share(t, late, late + 0.5);
      if (k <= 0 || k >= 1) continue;
      const [x, y] = [w * (0.14 + 0.072 * n) + Math.sin(k * 7 + n * 2) * 9, foot - k * h * 0.72];
      const r = 10 + k * 24;
      const thick = Math.sin(k * Math.PI);
      // a few lumps of it, run together, thinning out under them
      const lumps = [0, 1, 2, 3].map((l) => [x + Math.sin(n * 3.1 + l * 2.3) * r * 0.8, y + l * r * 0.62 - r * 0.7, r * (1 - l * 0.17)]);
      easel.shape(x - r * 1.9, y - r * 1.8, r * 3.8, r * 3.8, (i, j) => {
        let most = 0;
        for (const [lx, ly, lr] of lumps) most = Math.max(most, 1 - Math.hypot(i - lx, j - ly) / lr);
        if (most <= 0) return;
        const much = Math.min(1, most * 3) * thick * (0.62 - ((j - y) / (r * 3)) * 0.5);
        return Easel.dots(i, j, much) && (j - y < r * 0.2 - Math.abs(i - x) * 0.3 ? "a" : "m");
      });
    }
  };

  const easel = easelOn(
    stage,
    0,
    (at, p) => {
      const { w, h } = at;
      const baked = share(p, ...BAKE);
      const warm = Math.min(easeInOut(share(p, SET[0], BAKE[0] + 0.08)), 1 - easeInOut(share(p, DONE[1], OUT[1])) * 0.55);
      const step = Math.round(warm * WARMTHS);
      at.paste(inside[step] ?? inside[0]);
      const near = easeInOut(share(p, ...OUT));
      const risen = easeInOut(share(baked, 0, 0.8));
      const brown = share(baked, 0.28, 1);
      const shut = easeInOut(share(p, ...SHUT)) * (1 - easeInOut(share(p, ...OPEN)));
      if (near <= 0) tray(at, 0, risen, brown);
      // what's round the cavity's in front of what's in it
      if (front) for (let y = 0; y < h; y++) if (y < PANEL || y >= h - FOOT) for (let x = 0; x < w; x++) at.set(x, y, "e");
      door(at, shut, warm);
      panel(at);
      const turned = easeInOut(share(p, ...SET));
      knob(at, 34, 22, 11, 2.3 * turned - near * 2.3, warm > 0.3);
      knob(at, 64, 22, 11, 0, false);
      knob(at, 94, 22, 11, -0.7, false);
      // the timer, wound up and running down. It rattles once it's done
      const ringing = p > DONE[0] && p < DONE[1];
      knob(at, clockAt(w) - 20, 22, 12, (turned - baked) * 4.4 + (ringing ? Math.sin(p * 2600) * 0.22 : 0), true);
      if (ringing) for (const [dx, dy] of [[-17, -7], [-18, 1], [16, -7], [17, 1], [-13, -13], [12, -13]]) at.rect(clockAt(w) - 20 + dx, 22 + dy, 2, 2, "v");
      steam(at, share(p, OPEN[0], 0.95), rackAt(h));
    },
    (at) => {
      inside = Array.from({ length: WARMTHS + 1 }, (_, n) => {
        at.clear();
        cavity(at, n / WARMTHS);
        return at.copy();
      });
      front = at.copy();
    },
  );

  // the tray once it's out, in front of the photos
  const nearer = easelOn(stage, 3, (at, p) => {
    const near = easeInOut(share(p, ...OUT));
    if (near <= 0) return;
    tray(at, near, 1, 1);
    steam(at, share(p, OPEN[0] + 0.1, 0.985), at.h + 10);
  });

  return {
    size(w, h) {
      easel.size(w, h);
      nearer.size(w, h);
      stage.style.setProperty("--clock-x", `${clockAt(Math.ceil(w / PX)) * PX}px`);
    },
    play(p, come) {
      easel.play(p, come);
      nearer.play(p, come);
      // to the quarter minute
      const left = Math.ceil(MINUTES * 4 * (p < BAKE[0] ? easeInOut(share(p, ...SET)) : 1 - share(p, ...BAKE))) * 15;
      parts.clock.textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`;
      parts.clock.style.visibility = p > DONE[0] && p < DONE[1] && Math.floor(p * 260) % 2 ? "hidden" : "";
      parts.photos.forEach((photo, n) => {
        const each = (UP[1] - UP[0]) * 0.6;
        const from = UP[0] + (n * (UP[1] - UP[0] - each)) / Math.max(1, parts.photos.length - 1);
        const t = share(p, from, from + each);
        // up past where it stops, and back
        const up = 1 - (1 - t) ** 3 * (1 - 1.6 * t);
        photo.style.transform = t >= 1 ? "" : `translateY(calc(var(--window) * ${(0.62 * (1 - up)).toFixed(4)}))`;
        photo.style.visibility = t > 0 ? "" : "hidden";
        photo.toggleAttribute("data-seen", p > from + each + 0.015);
      });
      parts.said.style.opacity = String(clamp(share(p, ...SAID), 0, 1));
    },
    remove() {
      easel.remove();
      nearer.remove();
    },
  };
};
