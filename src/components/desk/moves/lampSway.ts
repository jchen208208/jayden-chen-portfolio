import { copyLive } from "./picture";
import { canvas, COLS, ROOM_OF, ROWS, stamp } from "./room";

/**
 * The lamp's shade on its arm, for a moment after something's pulled its chain
 * (`ghost.ts`): each row of it's a bit further over than the one above.
 */

/** the part of the room it moves in: from under its arm to the chain's end, with room to
 *  go either way; the columns it's in itself; and the column of the chain, and the row
 *  it starts at */
const PART = { x: 233, y: 32, w: 25, h: 24 } as const;
const SHADE = { x: 238, w: 15 } as const;
const CHAIN = { x: 250, y: 43 } as const;
/** art pixels its chain's end goes, ms there and back, and ms till it's half that */
const SWAY = { far: 4.2, every: 620, fades: 520, over: 2100 } as const;

export function lampSway(desk: HTMLElement, box: HTMLElement, sheet: HTMLImageElement) {
  const { el, ctx } = canvas(PART.w, PART.h);
  el.className = "mv-sway";
  el.setAttribute("aria-hidden", "true");
  Object.assign(el.style, {
    left: `${(PART.x / COLS) * 100}%`,
    top: `${(PART.y / ROWS) * 100}%`,
    width: `${(PART.w / COLS) * 100}%`,
    height: `${(PART.h / ROWS) * 100}%`,
    visibility: "hidden",
  });
  box.append(el);
  const [whole, lit, notes] = [0, 1, 2].map(() => canvas(COLS, ROWS));
  let raf = 0;
  let from = 0;
  let pulled = 0;
  let drawn = "";
  const draw = (sway: number) => {
    const now = `${sway.toFixed(1)} ${pulled}`;
    if (now === drawn) return;
    drawn = now;
    const none = !sway && !pulled;
    el.style.visibility = none ? "hidden" : "";
    if (none) return;
    whole.ctx.clearRect(0, 0, COLS, ROWS);
    stamp(whole.ctx, sheet, ROOM_OF.lamp);
    copyLive(desk, lit.ctx, notes.ctx);
    whole.ctx.drawImage(lit.el, 0, 0);
    ctx.clearRect(0, 0, PART.w, PART.h);
    ctx.fillStyle = "#000";
    // (a pixel over each side of it, for where the two don't quite meet)
    ctx.fillRect(SHADE.x - PART.x - 1, 0, SHADE.w + 2, PART.h);
    for (let y = 0; y < PART.h; y++) {
      const row = PART.y + y;
      const over = Math.round((sway * (y + 1)) / PART.h);
      ctx.drawImage(whole.el, SHADE.x, row, SHADE.w, 1, SHADE.x - PART.x + over, y, SHADE.w, 1);
      // (the chain comes down out of it)
      if (pulled && row >= CHAIN.y) {
        ctx.fillStyle = "#000";
        ctx.fillRect(CHAIN.x - PART.x + over, y, 1, 1);
        ctx.drawImage(whole.el, CHAIN.x, Math.max(CHAIN.y, row - pulled), 1, 1, CHAIN.x - PART.x + over, y, 1, 1);
      }
    }
  };
  const tick = (now: number) => {
    const t = now - from;
    if (t > SWAY.over) return draw(0);
    draw(SWAY.far * Math.sin((t / SWAY.every) * Math.PI * 2) * 0.5 ** (t / SWAY.fades));
    raf = requestAnimationFrame(tick);
  };
  return {
    /** the chain's drawn down that many pixels */
    pull(much: number) {
      if (much === pulled) return;
      pulled = much;
      drawn = "";
      if (much) cancelAnimationFrame(raf);
      draw(0);
    },
    sway() {
      cancelAnimationFrame(raf);
      from = performance.now();
      raf = requestAnimationFrame(tick);
    },
    remove() {
      cancelAnimationFrame(raf);
      el.remove();
    },
  };
}
