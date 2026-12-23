/**
 * The guest board: a part for everyone who's left one, in the order they
 * came. A new one drops into the next place, and an iron comes down and
 * solders one end of it, then the other.
 */

import type { Part, Souvenir } from "@/lib/souvenirs/types";
import type { Scene, Stage } from "../PixelCanvas";
import { BOARD, IRON, IRON_H, JOINT_Y, JOINTS, PART, PART_ART, placeOf } from "./boardArt";

/** when (ms) each thing happens to a new one */
const DROP = 240;
const COME = 420;
const DWELL = 420;
const CROSS = 200;
const GO = 320;
const FIRST = DROP + COME;
const SECOND = FIRST + DWELL + CROSS;
const DONE = SECOND + DWELL + GO + 200;
/** a joint cools through these, a step each */
const COOL = 170;
const HEAT = ["n", "v", "x", "y", "z", "m"];
/** an LED takes a moment to catch */
const LIT = SECOND + 200;
const FLICKER = [60, 50, 90, 40];

const ease = (t: number) => 1 - (1 - Math.max(0, Math.min(1, t))) ** 3;

export type BoardScene = ReturnType<typeof makeBoard>;

export function makeBoard(stage: Stage) {
  let items: Souvenir[] = [];
  /** the new one's place, and how far on it is */
  let next = -1;
  let t = 0;
  let done: (() => void) | null = null;

  const lit = () => {
    let left = t - LIT;
    if (left < 0) return false;
    for (const [i, ms] of FLICKER.entries()) {
      if (left < ms) return i % 2 === 0;
      left -= ms;
    }
    return true;
  };
  /** the iron's tip, or null while it's away */
  const tip = (): readonly [number, number] | null => {
    const { x, y } = placeOf(next);
    const [a, b] = JOINTS.map((j) => x + j);
    const on = y + JOINT_Y;
    if (t < DROP || t > SECOND + DWELL + GO) return null;
    if (t < FIRST) {
      const away = 1 - ease((t - DROP) / COME);
      return [a + away * 46, on - away * 60];
    }
    if (t < FIRST + DWELL) return [a, on];
    if (t < SECOND) {
      const u = (t - FIRST - DWELL) / CROSS;
      return [a + (b - a) * u, on - Math.sin(u * Math.PI) * 5];
    }
    if (t < SECOND + DWELL) return [b, on];
    const u = ((t - SECOND - DWELL) / GO) ** 2;
    return [b + u * 46, on - u * 60];
  };

  return {
    show(all: Souvenir[], fresh: string | null, played: () => void) {
      items = all;
      const i = all.findIndex((s) => s.id === fresh);
      if (i >= 0 && i === next) return;
      [next, t, done] = [i, 0, i < 0 ? null : played];
      stage.wake();
    },
    step(dt: number) {
      if (next < 0) return false;
      t += dt;
      if (t < DONE) return true;
      const tell = done;
      [next, done] = [-1, null];
      tell?.();
      return false;
    },
    draw(ctx: CanvasRenderingContext2D) {
      ctx.drawImage(stage.art(BOARD), 0, 0);
      items.forEach((s, i) => {
        const { x, y } = placeOf(i);
        const isNew = i === next;
        const up = isNew ? Math.round((1 - ease(t / DROP)) * 14) : 0;
        const part = s.data as Part;
        // over the outline printed for it
        ctx.fillStyle = stage.ink("e");
        ctx.fillRect(x + 4, y + 1, PART.w - 8, PART.h - 1);
        ctx.drawImage(stage.art(PART_ART[part === "led" && isNew && !lit() ? "off" : part]), x, y - up);
        // its joints: solder, hot off the iron
        JOINTS.forEach((j, k) => {
          const since = isNew ? t - (k ? SECOND : FIRST) : Infinity;
          if (since < 0) return;
          const hot = HEAT[Math.min(HEAT.length - 1, Math.floor(Math.max(0, since - DWELL * 0.6) / COOL))];
          ctx.fillStyle = stage.ink(hot);
          ctx.fillRect(x + j - 1, y + JOINT_Y - 1, 3, 3);
          ctx.fillStyle = stage.ink(hot === "m" ? "a" : "n");
          ctx.fillRect(x + j - 1, y + JOINT_Y - 1, 1, 1);
        });
      });
      if (next < 0) return;
      // a curl of smoke off each joint as it's made
      const { x, y } = placeOf(next);
      JOINTS.forEach((j, k) => {
        for (let n = 0; n < 5; n++) {
          const age = (t - (k ? SECOND : FIRST) - n * 90) / 620;
          if (age < 0 || age > 1) continue;
          ctx.fillStyle = stage.ink(age < 0.4 ? "a" : age < 0.7 ? "b" : "c");
          ctx.fillRect(Math.round(x + j - 2 + Math.sin(age * 5 + n) * 2), Math.round(y + JOINT_Y - 3 - age * 15), 1, 1);
        }
      });
      const at = tip();
      if (at) ctx.drawImage(stage.art(IRON), Math.round(at[0]), Math.round(at[1]) - IRON_H + 1);
    },
  } satisfies Scene & Record<string, unknown>;
}
