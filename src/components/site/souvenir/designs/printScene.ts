/**
 * The print shelf: a visitor's drawing goes down a row at a time on the
 * printer, on the desk printer's own timeline (`desk/pixel/printJob`), then
 * hops over to the front of the shelf as the rest move up one.
 */

import { frameAt, planPrint, type Job, type Plan } from "@/components/desk/pixel/printJob";
import { PRINT, type Souvenir } from "@/lib/souvenirs/types";
import type { Scene, Stage } from "../PixelCanvas";
import { BACK, BAR, BED, HEAD, placeOf, RAIL, rowsOf, TIP } from "./printArt";

/** how much faster than the desk's: this one's being waited for */
const HASTE = 2;
/** how long (ms) the move over to the shelf takes, and how high it goes */
const MOVE = 620;
const HOP = 16;
const HALF = PRINT.side / 2;

const ease = (t: number) => (1 - Math.cos(Math.PI * Math.max(0, Math.min(1, t)))) / 2;

export type PrintScene = ReturnType<typeof makePrints>;

export function makePrints(stage: Stage) {
  let items: Souvenir[] = [];
  let art: (readonly string[])[] = [];
  /** the new one, while it's made: always the first */
  let fresh: string | null = null;
  let job: Job | null = null;
  let plan: Plan | null = null;
  let t = 0;
  let tell: { moving: () => void; done: () => void } | null = null;
  let told = false;

  return {
    show(all: Souvenir[], isNew: string | null, on: { moving: () => void; done: () => void }) {
      if (isNew && isNew === fresh) return;
      items = all;
      art = all.map((s) => rowsOf(s.data));
      [fresh, job, plan, t, tell, told] = [null, null, null, 0, on, false];
      if (isNew && all[0]?.id === isNew) {
        fresh = isNew;
        const rows = art[0];
        job = {
          tip: TIP,
          vase: rows.flatMap((row, y) => [...row].flatMap((l, x) => (l === "." ? [] : [[BED.x - HALF + x, BED.y - rows.length + y, l] as const]))),
        };
        plan = planPrint(job);
      }
      stage.wake();
    },
    step(dt: number) {
      if (!plan) return false;
      t += dt * (t < plan.total ? HASTE : 1);
      if (t >= plan.total && !told) {
        told = true;
        tell?.moving();
      }
      if (t < plan.total + MOVE) return true;
      [fresh, job, plan] = [null, null, null];
      tell?.done();
      return false;
    },
    draw(ctx: CanvasRenderingContext2D) {
      ctx.drawImage(stage.art(BACK), 0, 0);
      const frame = plan && job && t < plan.total ? frameAt(plan, job, t) : null;
      const over = plan ? ease((t - plan.total) / MOVE) : 1;
      items.forEach((_, i) => {
        if (i === 0 && frame) return;
        const to = placeOf(i);
        const from = !plan ? to : i ? placeOf(i - 1) : BED;
        const x = from.x + (to.x - from.x) * over;
        const y = from.y + (to.y - from.y) * over - Math.sin(over * Math.PI) * (i ? 3 : HOP);
        ctx.drawImage(stage.art(art[i]), Math.round(x - HALF), Math.round(y) - art[i].length);
      });
      frame?.cells.forEach(([x, y, l]) => {
        ctx.fillStyle = stage.ink(l);
        ctx.fillRect(x, y, 1, 1);
      });
      const [dx, dy] = [Math.round(frame?.dx ?? 0), Math.round(frame?.dy ?? 0)];
      ctx.drawImage(stage.art(RAIL.art), TIP[0] + RAIL.dx, TIP[1] + RAIL.dy + dy);
      ctx.drawImage(stage.art(HEAD.art), TIP[0] + HEAD.dx + dx, TIP[1] + HEAD.dy + dy);
      if (!frame) return;
      ctx.fillStyle = stage.ink("x");
      ctx.fillRect(BAR.x, BAR.y, Math.round(BAR.w * frame.progress), BAR.h);
      if (frame.hot) ctx.fillRect(TIP[0] + dx, TIP[1] + dy, 1, 1);
    },
  } satisfies Scene & Record<string, unknown>;
}
