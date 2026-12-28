import type { Player } from "../../scroll/Pinned";
import { easeInOut, placeIn, share } from "../../passage/stage";
import { Easel, easelOn } from "../easel";
import { bun } from "./bun";

/**
 * A fridge as big as the window. It starts right up against one of the photos on
 * its door and pulls back to the lot, and then the other door opens and the light
 * comes on.
 */

const BACK = [0, 0.46] as const;
const OPEN = [0.54, 0.8] as const;
const LIGHT = [0.6, 0.68] as const;
const SAID = [0.84, 0.92] as const;

/** the fridge in the window, art px: round it, and what's along its top */
const SIDE = 20;
const TOP = 10;

export const fridge = (parts: { world: HTMLElement; first: HTMLElement; prints: readonly HTMLElement[]; said: HTMLElement }) => (): Player => {
  const { world, first, prints, said } = parts;
  let [W, H] = [0, 0];
  let near = { s: 1, x: 0, y: 0 };
  let dark: Uint32Array | null = null;
  let lit: Uint32Array | null = null;

  const middle = (w: number) => Math.round(w / 2);
  const cold = (w: number, h: number) => ({ l: middle(w) + 2, r: w - SIDE - 3, t: TOP + 3, b: h });

  /** all that's in it */
  const food = (easel: Easel) => {
    const { l, r, t, b } = cold(easel.w, easel.h);
    const wide = r - l;
    const at = (n: number) => Math.round(l + wide * n);
    const shelves = [0.31, 0.55, 0.78].map((n) => Math.round(t + (b - t) * n));
    for (const y of shelves) easel.rect(l + 3, y, wide - 6, 1, "a").rect(l + 3, y + 1, wide - 6, 2, "c").rect(l + 3, y + 3, wide - 6, 1, "k");
    const [one, two, three] = shelves;
    /** a bottle, by its foot */
    const bottle = (x: number, foot: number, tall: number, ink: string, edge: string) =>
      easel.box(x - 5, foot - tall * 0.66, 10, tall * 0.66, ink, edge, "c").box(x - 2, foot - tall, 5, tall * 0.36, ink, edge, "c").rect(x - 3, foot - tall - 3, 7, 3, "m").rect(x - 4, foot - tall * 0.44, 8, 7, "a");
    const round = (x: number, foot: number, size: number, ink: string, edge: string) =>
      easel.shape(x - size, foot - size * 2, size * 2, size * 2, (i, j) => {
        const [dx, dy] = [i + 0.5 - x, j + 0.5 - (foot - size)];
        const d = Math.hypot(dx, dy);
        return d < size && (d > size - 1.3 ? edge : dx + dy < -size * 0.6 ? "v" : ink);
      });
    // milk, bottles, a jar
    const mx = at(0.12);
    easel.box(mx, one - 28, 19, 28, "a", "a", "m").shape(mx, one - 38, 19, 10, (i, j) => Math.abs(i - mx - 9) <= 4 + (j - one + 38) * 0.6 && (j === one - 38 ? "a" : "m"));
    easel.rect(mx + 7, one - 42, 5, 4, "m").rect(mx + 1, one - 18, 17, 9, "x").rect(mx + 4, one - 15, 11, 2, "s");
    bottle(at(0.33), one, 34, "e", "m");
    bottle(at(0.41), one, 27, "y", "x");
    const jx = at(0.53);
    easel.box(jx, one - 18, 18, 18, "z", "a", "b").rect(jx + 1, one - 21, 16, 3, "m").rect(jx + 3, one - 13, 12, 6, "a").rect(jx + 2, one - 17, 1, 14, "v");
    // eggs
    const ex = at(0.7);
    for (let n = 0; n < 5; n++) easel.shape(ex + 1 + n * 9, one - 14, 8, 11, (i, j) => Math.hypot((i + 0.5 - ex - 5 - n * 9) / 4, (j + 0.5 - one + 8) / 5.6) < 1 && (i - ex - n * 9 < 4 ? "v" : "a"));
    easel.box(ex - 1, one - 7, 48, 7, "b", "m", "c");
    for (let n = 1; n < 5; n++) easel.rect(ex + n * 9, one - 6, 1, 5, "c");
    // pineapple buns, on a plate
    const px = at(0.3);
    for (const n of [-1, 1]) bun(easel, px + n * 15, two - 4, 15, 1, 1);
    bun(easel, px, two - 4, 16, 1, 1);
    easel.rect(px - 38, two - 4, 76, 2, "a").rect(px - 26, two - 2, 52, 2, "m");
    // a bowl with its lid on
    const bx = at(0.76);
    easel.shape(bx - 20, two - 20, 40, 20, (i, j) => {
      const [dx, dy] = [Math.abs(i + 0.5 - bx), j - two + 20];
      const half = 20 - Math.max(0, dy - 4) ** 2 * 0.035;
      return dx < half && (dy < 1 ? "a" : dy < 3 ? "b" : dx > half - 1.4 ? "m" : "c");
    });
    easel.rect(bx - 3, two - 23, 6, 3, "m");
    // and tomatoes, cheese and a box of something
    for (const [n, size] of [[0.1, 7], [0.2, 8], [0.31, 6]] as const) {
      round(at(n), three, size, "y", "z");
      easel.rect(at(n) - 2, three - size * 2 - 1, 5, 1, "b").rect(at(n), three - size * 2 - 2, 1, 2, "b");
    }
    const cx = at(0.42);
    easel.shape(cx, three - 18, 32, 18, (i, j) => {
      const down = j - three + 18;
      if (i - cx > 32 || down < 9 - (i - cx) * 0.28) return;
      const hole = Math.hypot(i - cx - 11, down - 13) < 2.4 || Math.hypot(i - cx - 22, down - 9) < 3;
      return down < 11 - (i - cx) * 0.28 ? "n" : hole ? "y" : i - cx > 30 ? "y" : "v";
    });
    easel.box(at(0.68), three - 22, 44, 22, "c", "m", "k").rect(at(0.68) + 3, three - 25, 38, 3, "a").rect(at(0.68) + 5, three - 15, 14, 1, "b").rect(at(0.68) + 5, three - 12, 22, 1, "b");
    // the drawer along the bottom, and what's in it
    const [dt, db] = [three + 9, b - 12];
    easel.box(l + 6, dt, wide - 12, db - dt, "e", "b", "k").rect(l + 9, dt + 7, wide - 18, db - dt - 11, "k");
    for (let n = 0; n < 9; n++) {
      const x = l + 22 + (n * (wide - 46)) / 8;
      if (n % 3 === 1) easel.shape(x - 8, dt + 9, 16, db - dt - 13, (i, j) => Math.hypot((i - x) / 8, (j - db + 10) / 9) < 1 && ((i + j) % 4 ? "b" : "m"));
      else easel.rect(x - 2, dt + 13 + (n % 2) * 3, 5, db - dt - 18 - (n % 2) * 3, n % 2 ? "y" : "z").rect(x - 1, dt + 9 + (n % 2) * 2, 3, 4, "b");
    }
    easel.rect(middle(easel.w) + wide / 2 - 14, dt + 2, 28, 3, "a");
  };

  const inside = (easel: Easel, on: boolean) => {
    const { l, r, t, b } = cold(easel.w, easel.h);
    easel.rect(l, t, r - l, b - t, "k");
    easel.rect(l + 3, t + 4, r - l - 6, b - t, "2");
    if (on)
      easel.shape(l + 3, t + 4, r - l - 6, b - t, (i, j) => {
        const down = Math.hypot((i - (l + r) / 2) / (r - l), (j - t) / (b - t) / 1.1);
        return Easel.dots(i, j, 0.75 - down * 0.8) ? "z" : Easel.dots(i + 1, j + 3, 1.3 - down) && "s";
      });
    food(easel);
    // its lamp
    const mid = (l + r) / 2;
    easel.box(mid - 22, t + 3, 44, 7, on ? "n" : "c", on ? "n" : "b", on ? "x" : "k");
    if (on) easel.rect(mid - 26, t + 10, 52, 1, "x");
  };

  /** what doesn't move: round the fridge, and its other door */
  const front = (easel: Easel) => {
    const { w, h } = easel;
    const mid = middle(w);
    easel.rect(SIDE - 3, TOP - 3, w - SIDE * 2 + 6, h, "k");
    easel.box(SIDE, TOP, mid - SIDE - 1, h + 4, "e", "a", "k").rect(SIDE + 1, TOP + 1, mid - SIDE - 4, 1, "c");
    easel.box(mid - 14, h * 0.36, 5, h * 0.36, "m", "a", "c").rect(mid - 13, h * 0.36 + h * 0.36, 5, 2, "k");
  };

  /** the door that opens, `open` 0 to 1: it's hinged down its far side */
  const door = (easel: Easel, open: number) => {
    const { w, h } = easel;
    const [l, r] = [middle(w) + 1, w - SIDE];
    const wide = Math.max(9, (r - l) * Math.cos(open * 1.5));
    const x = Math.round(r - wide);
    // its shadow on what's in there
    if (open > 0 && open < 1) easel.shape(x - 8, TOP, 8, h, (i, j) => Easel.dots(i, j, 0.55) && "k");
    easel.box(x, TOP, wide, h + 4, "e", "a", "k");
    // how thick it is, once it's seen edge on
    const thick = Math.round(7 * Math.sin(open * 1.5));
    if (thick > 1) easel.rect(x, TOP, thick, h, "b").rect(x, TOP, 1, h, "a").rect(x + thick, TOP, 1, h, "k");
    const handle = Math.round(9 * Math.cos(open * 1.5));
    if (wide > 40) easel.box(x + thick + handle, h * 0.36, Math.max(3, 5 * Math.cos(open * 1.5)), h * 0.36, "m", "a", "c");
  };

  const easel = easelOn(
    world,
    0,
    (at, p) => {
      const open = easeInOut(share(p, ...OPEN));
      // (it flickers as it comes on)
      const on = share(p, ...LIGHT);
      at.paste((on > 0.15 && on < 0.3) || (on > 0.45 && on < 0.55) || on > 0.7 ? lit! : dark!);
      door(at, open);
    },
    (at) => {
      [dark, lit] = [false, true].map((on) => {
        at.clear();
        front(at);
        inside(at, on);
        return at.copy();
      });
    },
  );
  // the magnets, over what they're holding up
  const magnets = easelOn(world, 3, (at) => {
    prints.forEach((print, n) => {
      const box = placeIn(world, print);
      const [x, y] = [Math.round((box.x + box.w / 2) / 3), Math.round(box.y / 3)];
      at.shape(x - 6, y - 4, 13, 13, (i, j) => {
        const [dx, dy] = [i - x, j - y - 2];
        const d = Math.hypot(dx, dy);
        if (d > 5.6) return;
        if (d > 4.6) return dx + dy < 0 ? "v" : "y";
        // a tennis ball, a bun, and a plain one
        if (n % 4 === 0) return Math.abs(Math.hypot(dx - 6, dy) - 5) < 0.6 || Math.abs(Math.hypot(dx + 6, dy) - 5) < 0.6 ? "n" : "x";
        if (n % 4 === 1) return (dx + dy + 20) % 4 === 0 || (dx - dy + 20) % 4 === 0 ? "z" : "x";
        return n % 4 === 2 ? (d < 2 ? "e" : "a") : dx + dy < -2 ? "n" : "x";
      });
    });
  });

  return {
    size(w, h) {
      [W, H] = [w, h];
      world.style.transform = "";
      easel.size(w, h);
      magnets.size(w, h);
      const at = placeIn(world, first);
      const s = Math.max(W / (at.w - 6), H / (at.h - 6));
      const [cx, cy] = [at.x + at.w / 2, at.y + at.h / 2];
      // the one spot that stays put while the rest of it comes in round it
      near = { s, x: (s * cx - W / 2) / (s - 1), y: (s * cy - H / 2) / (s - 1) };
      world.style.transformOrigin = `${near.x}px ${near.y}px`;
    },
    play(p, come) {
      const s = near.s ** (1 - easeInOut(share(p, ...BACK)));
      world.style.transform = s > 1.0005 ? `scale(${s})` : "";
      easel.play(p, come);
      magnets.play(p, come);
      prints.forEach((print, n) => print.toggleAttribute("data-seen", print.contains(first) || p > BACK[1] - 0.06 + n * 0.03));
      said.style.opacity = String(share(p, ...SAID));
    },
    remove() {
      easel.remove();
      magnets.remove();
      world.style.transform = "";
    },
  };
};
