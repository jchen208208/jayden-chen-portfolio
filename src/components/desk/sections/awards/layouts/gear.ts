import type { View } from ".";
import { TENNIS } from "@/lib/site";
import { GEAR } from "../kit/gear";
import { shelf } from "../kit/shelf";
import { SLAT, hook, note, whiteboard } from "../kit/wall";
import { even, lengthOf, wordsOf, type Word } from "../story";

/**
 * What's further in, as a sports shop's wall (`kit/wall.ts`): the racket and
 * the cap on hooks, my week on a whiteboard, the rest of the gear on a shelf,
 * and how the tennis came about on notes, one to a sentence, each stuck up a
 * little over from the one before: out to the right, and back.
 */

const [W, H] = [520, SLAT * 9];

/** the notes' type, art px: how wide a letter is, and one line to the next */
export const NOTE = { letter: 4.35, leading: 11 };
const [PAD, HEAD, FOOT, GAP] = [9, 7, 6, 8];
/** the most letters on a line, and how far over each note is */
const MOST = 34;
const OVER = [0, 20, 32, 10];
const LEFT = 82;

export type Noted = { x: number; y: number; w: number; h: number; lines: Word[][]; art: ReturnType<typeof note> };

export const NOTES: readonly Noted[] = (() => {
  const all = TENNIS.story.map((said) => {
    const lines = even(wordsOf(said, TENNIS.stressed), MOST);
    const w = Math.ceil(Math.max(...lines.map(lengthOf)) * NOTE.letter) + PAD * 2;
    const h = HEAD + lines.length * NOTE.leading + FOOT;
    return { lines, w, h, art: note(w, h) };
  });
  const tall = all.reduce((sum, { h }) => sum + h + GAP, -GAP);
  let y = Math.round((H - tall) / 2) + 2;
  return all.map((one, n) => {
    const placed = { ...one, x: LEFT + OVER[n % OVER.length], y };
    y += one.h + GAP;
    return placed;
  });
})();
export const NOTE_PAD = { x: PAD, y: HEAD };

const BOARD = { x: 302, y: 7, w: 214, h: 150 };
export const BOARD_WEEK = { x: BOARD.x + 8, y: BOARD.y + 24, w: 199, h: BOARD.h - 8 - 24 - 8 };
const LOW = 214;
const onShelf = (gear: "shoes" | "ballCan" | "bottle", x: number) => ({ gear, x, y: LOW - GEAR[gear].h });

export const GEAR_WALL: View = {
  w: W,
  h: H,
  cast: true,
  things: [
    { art: hook(0), x: 32, y: SLAT * 3 - 6 },
    { art: hook(0), x: 28, y: SLAT * 7 - 6 },
    { art: whiteboard(BOARD.w, BOARD.h), x: BOARD.x, y: BOARD.y },
    ...[34, 170].map((x) => ({ art: hook(7), x: BOARD.x + x, y: -6 })),
    { art: shelf(BOARD.w, [14, 200]), x: BOARD.x, y: LOW },
  ],
  gear: [{ gear: "racket", x: 10, y: 10 }, { gear: "cap", x: 14, y: SLAT * 7 - 1 }, onShelf("shoes", 314), onShelf("ballCan", 428), onShelf("bottle", 472)],
};
