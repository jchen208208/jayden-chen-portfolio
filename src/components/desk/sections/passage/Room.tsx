"use client";

import { useEffect, useRef } from "react";
import { BEAM, drawStage, type Plan } from "./rooms";
import { DARK_GREYS, mix, onRelight, painter, placeIn, readInks, type Inks, type Paint } from "./stage";

/**
 * The room the awards are in, behind them (`rooms.ts`): drawn to fit, from
 * where their shelf is in it. It's on the shelf's own pixels, so its lines
 * and the shelf's meet.
 */

export const ROOMS: Record<string, { name: string; draw?: (paint: Paint, plan: Plan) => void }> = {
  stage: { name: "Stage", draw: drawStage },
  black: { name: "Black" },
};

/** px an art pixel: the shelf's (`--px`) */
const PX = 3;
/** how far past the window it's drawn all round, of the window's longer side:
 *  the furthest off the awards are ever seen (`throughFrame.ts`) */
const SPARE = 0.045;

function inksOf(): Inks {
  const inks = readInks();
  // the walls' greys again with the light on them, one beam of it or two
  const lit = Object.keys(DARK_GREYS).flatMap((ink) => [1, 2].map((beams) => [`${ink}+${beams}`, mix(inks[ink], inks.x, BEAM[beams])]));
  return { ...inks, ...Object.fromEntries(lit) };
}

export function Room({ kind }: { kind: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const draw = ROOMS[kind]?.draw;

  useEffect(() => {
    const canvas = ref.current;
    const home = canvas?.parentElement;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !home || !ctx || !draw) return;

    const redraw = () => {
      const boards = [...home.querySelectorAll<HTMLElement>(".shelf-board")].map((board) => placeIn(home, board));
      const labels = [...home.querySelectorAll<HTMLElement>(".award-label")].map((label) => placeIn(home, label));
      if (!labels.length || !home.clientWidth) return;
      // (on a court they stand on no boards)
      if (!boards.length) boards.push(...labels);
      const row = boards.filter((board) => board.y === boards[0].y);
      const left = Math.min(...row.map((board) => board.x));
      // a little up and left of the corner, so an art pixel starts where the shelf does
      const [offX, offY] = [((left % PX) - PX) % PX, ((boards[0].y % PX) - PX) % PX];
      const art = (v: number, off: number) => Math.round((v - off) / PX);
      const spare = Math.ceil((Math.max(home.clientWidth, home.clientHeight) * SPARE) / PX);
      const plan: Plan = {
        w: Math.ceil((home.clientWidth - offX) / PX),
        h: Math.ceil((home.clientHeight - offY) / PX),
        spare,
        left: art(left, offX),
        right: art(Math.max(...row.map((board) => board.x + board.w)), offX),
        foot: art(Math.max(...labels.map((label) => label.y + label.h)), offY),
      };
      canvas.width = plan.w + spare * 2;
      canvas.height = plan.h + spare * 2;
      canvas.style.cssText = `left:${offX - spare * PX}px;top:${offY - spare * PX}px;width:${canvas.width * PX}px;height:${canvas.height * PX}px`;
      ctx.translate(spare, spare);
      draw(painter(ctx, inksOf()), plan);
    };

    // (it's called once as it starts to watch)
    const ro = new ResizeObserver(redraw);
    ro.observe(home);
    const shelf = home.querySelector("[data-beyond]");
    if (shelf) ro.observe(shelf);
    const stop = onRelight(redraw);
    return () => {
      ro.disconnect();
      stop();
    };
  }, [draw]);

  return draw ? <canvas ref={ref} aria-hidden className="passage-room" /> : null;
}
