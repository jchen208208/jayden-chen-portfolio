/**
 * Lights out: one of the cast under a lamp at the end of the footer. On the
 * way back to the top they hop up, pull its chain, and the light's off.
 */

import { Actor, perform } from "../cast/actor";
import type { Scene, Stage } from "../cast/CastStage";
import { drawSprite, frameAt, unlit } from "../cast/sprites";
import { nextOn, onNow } from "../cast/turns";
import { STAND } from "./Corner";
import { BEAM, BULB, CHAIN, LAMP } from "./lampArt";

/** a pull (ms): up to the chain, hanging off it, and down again */
const RISE = 190;
const HANG = 120;
const DROP = 160;
/** how far the chain gives */
const GIVE = 3;
/** how long the dark's there to be seen before the page moves */
const DARK = 230;

export type LightsScene = Scene & {
  /** pulls the chain. False if it's being pulled already */
  pull(): boolean;
  /** lights off, then `go`. False if they're off, or there's no waiting */
  leave(go: () => void): boolean;
};

export function makeLights({ cast, floor, reduced, art, ink }: Stage, onLight: (on: boolean) => void): LightsScene {
  const stand = () => new Actor(cast[onNow()], STAND, 0);
  let who = stand();
  let lit = true;
  let pulling: { t: number; done: boolean } | null = null;
  let leaving: { t: number; go: () => void } | null = null;
  onLight(true);

  const flip = () => {
    lit = !lit;
    onLight(lit);
  };
  const pull = () => {
    if (pulling) return false;
    if (reduced) {
      flip();
      return true;
    }
    who.moving = false;
    who.up = who.vy = 0;
    who.t = 0;
    pulling = { t: 0, done: false };
    return true;
  };
  /** how high the top of their head has to go to have the chain's end */
  const reach = () => floor - CHAIN.end + 2 - who.sprite.h;
  const height = () => {
    if (!pulling) return who.up;
    const { t } = pulling;
    if (t < RISE) return reach() * (1 - (1 - t / RISE) ** 2);
    if (t < RISE + HANG) return reach() - GIVE;
    return (reach() - GIVE) * (1 - ((t - RISE - HANG) / DROP) ** 2);
  };
  const move = () => !pulling && !leaving && perform(who, [who]);

  return {
    arrive() {},
    away() {
      nextOn();
      who = stand();
      pulling = leaving = null;
      if (!lit) flip();
    },
    pull,
    leave(go) {
      if (reduced || !lit || leaving) return false;
      if (!pulling) pull();
      leaving = { t: 0, go };
      return true;
    },
    step(dt) {
      if (!reduced || who.moving) who.step(dt);
      if (pulling) {
        pulling.t += dt;
        if (!pulling.done && pulling.t > RISE + HANG / 2) {
          pulling.done = true;
          flip();
        }
        if (pulling.t >= RISE + HANG + DROP) pulling = null;
      }
      if (!leaving || lit) return;
      leaving.t += dt;
      if (leaving.t < DARK) return;
      const { go } = leaving;
      leaving = null;
      go();
    },
    draw(ctx) {
      const y = (r: number) => floor - LAMP.length + r;
      if (lit) {
        // the light, a step wider every few rows
        ctx.fillStyle = ink("x", 0.09);
        for (let r = BEAM.top; r < LAMP.length; r++) {
          const w = Math.round(BEAM.half + ((BEAM.foot - BEAM.half) * (r - BEAM.top)) / (LAMP.length - BEAM.top));
          ctx.fillRect(STAND - w, y(r), w * 2 + 1, 1);
        }
        for (const [w, l] of [[BEAM.foot, "y"], [BEAM.foot - 8, "x"], [BEAM.foot - 20, "v"]] as const) {
          ctx.fillStyle = ink(l);
          ctx.fillRect(STAND - w, floor, w * 2 + 1, 1);
        }
      }
      ctx.drawImage(art(LAMP), 0, y(0));
      const bulb = lit ? BULB.on : BULB.off;
      ctx.drawImage(art(bulb.rows), bulb.x, y(bulb.y));
      const down = pulling && pulling.t >= RISE && pulling.t < RISE + HANG ? GIVE : 0;
      for (let r = CHAIN.top; r <= CHAIN.end; r++) {
        const end = CHAIN.end - r;
        ctx.fillStyle = ink(end === 0 ? (lit ? "y" : "b") : end === 1 ? (lit ? "x" : "m") : r % 2 ? "b" : "c");
        // pulled, its beads spread
        ctx.fillRect(CHAIN.x, y(r + Math.round((down * (r - CHAIN.top)) / (CHAIN.end - CHAIN.top))), 1, 1);
      }

      const s = lit ? who.sprite : unlit(who.sprite);
      if (!pulling) {
        if (lit) return who.draw(ctx, floor);
        return drawSprite(ctx, s, who.frame(), who.x, floor - who.up);
      }
      const h = height();
      drawSprite(ctx, s, frameAt(s, h > 4 && s.anims.fall ? "fall" : "idle", pulling.t), who.x, floor - h);
    },
    hover: (x, y) => (!pulling && !leaving && who.hit(x, y, floor) ? who : null),
    linger: () => {
      if (!reduced) move();
    },
    tap(x, y) {
      if (who.hit(x, y, floor)) move();
    },
  };
}
