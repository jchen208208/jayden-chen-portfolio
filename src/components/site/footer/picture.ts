import { clamp } from "@/lib/svg";
import { flames, smoke, sparks } from "./camp/burning";
import { lake, MOON, moon, mountains, reflected, SHORE, STARS, TOPS, WATER, water, woods } from "./camp/land";
import { camp, FLAMES, SMOKE, TOAST, toast } from "./camp/things";
import { loaded } from "./cast/shared";
import { drawSprite } from "./cast/sprites";
import type { Layout, Part, Place } from "./layout";
import { drawings, live } from "./paint";
import { ASLEEP, BAG, beanbag, byTheTV, corner, CORN_AT, GLASS, OPENS, PANE, popcorn, sashes, SHEET as ROOM } from "./room/art";
import { FREEDOM } from "./room/freedom";
import { PAGES } from "./ways";

/**
 * The end of the page, drawn: the other corner of the desk's room, with what's outside in
 * its window, and then only that. What there is to see of it is all in `Look`, so it's
 * the same picture whichever way it's been got to.
 */

export type Look = {
  /** how far out of the window we are, and then how far down to the camp, 0 to 1 */
  out: number;
  down: number;
  /** ms the TV's been on, or null if it's off */
  tv: number | null;
  /** px the beanbag's gone down by */
  gives: number;
  /** the ghost's on that, with its popcorn */
  sat: boolean;
  /** whoever's in bed has an eye open */
  woken: boolean;
  /** rows and columns the stick is from where the ghost holds it, and if what's on the
   *  end of it's done */
  stick: { x: number; y: number };
  done: boolean;
  /** ms, for what goes on by itself */
  now: number;
};

/** it's pages on the signpost: where each board is */
let art: ReturnType<typeof camp> | null = null;
const campArt = () => (art ??= camp(PAGES.map((p) => p.label)));

let inRoom: ReturnType<typeof corner> | null = null;
const roomArt = () => (inRoom ??= corner());

const SHEETS = {
  moon,
  mountains,
  // (and what's in the water, which takes a while as well)
  lake: () => {
    reflected();
    return lake();
  },
  woods,
  ground: () => campArt().back,
  signs: () => campArt().front,
  raw: () => toast(false),
  done: () => toast(true),
  room: () => roomArt().back,
  blanket: () => roomArt().front,
  popcorn,
  screen: () => FREEDOM,
} as const;
type Name = keyof typeof SHEETS | `sash-${number}` | `bag-${number}` | `lit-${number}`;
const rowsOf = (name: Name) => {
  const [what, n] = name.split("-");
  if (what === "sash") return sashes(Number(n));
  if (what === "bag") return beanbag(Number(n));
  if (what === "lit") return byTheTV(beanbag(Number(n)), BAG.x - 4, BAG.y);
  return SHEETS[name as keyof typeof SHEETS]();
};
/** all there is that's any work to draw, in the order it's needed */
export const AHEAD: readonly Name[] = ["room", "blanket", "screen", "moon", "mountains", "lake", "woods", "ground", "signs", ...Array.from({ length: OPENS + 1 }, (_, n) => `sash-${n}` as const)];

/** how many drawings a second of the fire, the water, and the room */
export const FPS = { fire: 14, water: 7, room: 10 } as const;
/** how fast it all burns, next to how `burning` has it */
const PACE = 0.68;
/** how much there is to see of the smoke */
const SMOKY = 0.3;
/** the cast's pixels, next to the room's */
const FINE = 2 / 3;
/** which of the drawings of whoever's in bed has their eyes shut, or open */
const EYES = { shut: 5, open: 0 } as const;
/** ms to a breath */
const BREATH = 3400;
/** ms the TV takes to come on */
const COMES_ON = 380;

export function picture() {
  const all = drawings<Name>(rowsOf);
  const [fire, smokes, waves] = [live(FLAMES.w, FLAMES.h), live(SMOKE.w, SMOKE.h), live(WATER.w, WATER.h)];
  /** what the water was last drawn for: when, and in which light */
  let wet: readonly [number, unknown] = [-1, null];

  /** what's drawn next is in a sheet's own pixels, that's at `at`: `k`, canvas px to one
   *  of the screen's */
  const on = (ctx: CanvasRenderingContext2D, k: number, { x, y, px }: Place) => ctx.setTransform(px * k, 0, 0, px * k, Math.round(x * k), Math.round(y * k));

  function drawLand(ctx: CanvasRenderingContext2D, k: number, where: Layout, look: Look) {
    const at = (part: Part) => on(ctx, k, where.land(part, look.out, look.down));
    const inks = all.inks();
    at("sky");
    for (const { x, y, l, big } of STARS) {
      ctx.fillStyle = `rgb(${inks[l].join(" ")})`;
      ctx.fillRect(x, y, 1, 1);
      if (!big) continue;
      ctx.fillStyle = `rgb(${inks.c.join(" ")})`;
      for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) ctx.fillRect(x + dx, y + dy, 1, 1);
    }
    ctx.drawImage(all.get("moon"), MOON.x - MOON.r, MOON.y - MOON.r);
    at("mountains");
    ctx.drawImage(all.get("mountains"), 0, 0);
    at("lake");
    ctx.drawImage(all.get("lake"), 0, TOPS.lake);
    // (none of it's in the window till we're on our way out of that)
    if (look.out > 0) {
      const tide = Math.floor((look.now / 1000) * FPS.water) / FPS.water;
      if (wet[0] !== tide || wet[1] !== inks) {
        waves.draw(inks, (put) => water(tide, put));
        wet = [tide, inks];
      }
      ctx.drawImage(waves.el, 0, SHORE);
    }
    if (look.out < 1) return;
    at("woods");
    ctx.drawImage(all.get("woods"), 0, TOPS.woods);
    at("camp");
    ctx.drawImage(all.get("ground"), 0, 0);
    const t = 3.4 + (Math.floor((look.now / 1000) * FPS.fire) / FPS.fire) * PACE;
    smokes.draw(inks, (put) => smoke(SMOKE, t, put));
    ctx.globalAlpha = SMOKY;
    ctx.drawImage(smokes.el, SMOKE.x - SMOKE.w / 2, SMOKE.y - SMOKE.h);
    ctx.globalAlpha = 1;
    fire.draw(inks, (put) => {
      sparks(9, 60, FLAMES.h - 14, t, (x, y, l) => put((FLAMES.w - 60) / 2 + x, y, l));
      flames(FLAMES, t, put);
    });
    ctx.drawImage(fire.el, FLAMES.x - FLAMES.w / 2, FLAMES.y - FLAMES.h);
    ctx.drawImage(all.get("signs"), 0, 0);
    ctx.drawImage(all.get(look.done ? "done" : "raw"), TOAST.x + look.stick.x, TOAST.y + look.stick.y);
  }

  function drawTV(ctx: CanvasRenderingContext2D, ms: number) {
    const { x, y, w, h } = GLASS;
    // it comes on from a line across the middle of it, as an old one did
    const comes = clamp(ms / COMES_ON, 0, 1);
    const [wide, tall] = [w * clamp(comes / 0.35, 0, 1), Math.max(1, h * clamp((comes - 0.35) / 0.65, 0, 1))];
    ctx.save();
    ctx.beginPath();
    ctx.rect(x + (w - wide) / 2, y + (h - tall) / 2, wide, tall);
    ctx.clip();
    ctx.drawImage(all.get("screen"), x, y, w, h);
    if (comes < 1) {
      ctx.fillStyle = `rgb(${all.inks().n.join(" ")} / ${1 - comes})`;
      ctx.fillRect(x, y, w, h);
    }
    ctx.restore();
  }

  function drawRoom(ctx: CanvasRenderingContext2D, k: number, where: Layout, look: Look) {
    on(ctx, k, where.nearer(look.out));
    // its floor goes as far either side as the desk's does
    ctx.fillStyle = `rgb(${all.inks().c.join(" ")})`;
    ctx.fillRect(-40, ROOM.floor, 491, 1);
    ctx.drawImage(all.get("room"), 0, 0);
    const cast = loaded();
    const breath = (look.now % BREATH) / BREATH > 0.45 ? FINE : 0;
    if (cast) drawSprite(ctx, cast.crumb, cast.crumb.anims.idle![look.woken ? EYES.open : EYES.shut][0], ASLEEP.x, ASLEEP.y + (look.woken ? 0 : breath), FINE);
    ctx.drawImage(all.get("blanket"), 0, 0);
    if (look.tv !== null) drawTV(ctx, look.tv);
    // (it's got four rows to spare at the top)
    ctx.drawImage(all.get(`${look.tv === null ? "bag" : "lit"}-${look.gives}`), BAG.x - 4, BAG.y);
    if (look.sat) ctx.drawImage(all.get("popcorn"), CORN_AT.x, CORN_AT.y);
    ctx.drawImage(all.get(`sash-${Math.round(clamp((look.out - 0.04) / 0.26, 0, 1) * OPENS)}`), 0, 0);
  }

  return {
    all,
    relight: all.relight,
    draw(ctx: CanvasRenderingContext2D, k: number, where: Layout, look: Look) {
      const { width, height } = ctx.canvas;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, width, height);
      ctx.imageSmoothingEnabled = false;
      if (look.out < 1) {
        ctx.save();
        on(ctx, k, where.nearer(look.out));
        ctx.beginPath();
        ctx.rect(PANE.x, PANE.y, PANE.w, PANE.h);
        ctx.clip();
        drawLand(ctx, k, where, look);
        ctx.restore();
        drawRoom(ctx, k, where, look);
      } else drawLand(ctx, k, where, look);
    },
  };
}
export type Picture = ReturnType<typeof picture>;

/** how it looks when it isn't going anywhere: each of the two, all there is in it */
const STILL = { tv: COMES_ON, gives: 0, woken: false, stick: { x: 0, y: 0 }, done: true, now: 0 } as const;
export const INSIDE: Look = { ...STILL, out: 0, down: 0, sat: true };
export const OUTSIDE: Look = { ...STILL, out: 1, down: 1, sat: false };
