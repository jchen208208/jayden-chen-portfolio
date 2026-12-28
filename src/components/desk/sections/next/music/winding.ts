import { share } from "../../passage/stage";
import type { ScenePlayer } from "../chain/links";
import { Easel, PX, easelOn } from "../easel";
import { spinner } from "./spin";
import { casing, hub, lid, paper, reelOf, shell, shine, tapeIn, wound, type Box, type Tape } from "./tapeArt";

/**
 * The cassette, as it's scrolled: its tape's wound from one reel onto the other, and
 * goes from song to song. The one it's got to is gone over in highlighter, on the
 * paper in its case. It's brought in from the places by their route, which is wound
 * up as its tape (`becomes.ts`), and the rest's drawn round that.
 */

export type MusicPlayer = ScenePlayer & {
  /** which song's on, if one is */
  playing(id: number | null): void;
};

/** how far through the way in (0 to 1) what's when */
export const BECOMES = {
  /** the route runs on, from the map to where it's wound up */
  run: [0.05, 0.42],
  /** goes round and round there */
  wind: [0.42, 0.78],
  /** and the rest's drawn round it */
  rest: [0.76, 0.95],
} as const;

/** when the first song's begun and the last's over */
const [FROM, TO] = [0.08, 0.94];
/** how much of a song goes by while it's gone over */
const OVER = 0.3;
export const shownAt = (n: number, many: number) => FROM + ((n + 0.6) * (TO - FROM)) / many;

/** how far ahead of the rest its edges are drawn, how ragged that is, and how long
 *  after the cassette the case is, art px */
const [AHEAD, RAGGED, AFTER] = [26, 16, 34];

const inside = ({ x, y, w, h }: Box, i: number, j: number) => i >= x && j >= y && i < x + w && j < y + h;

export const winding = ({ card, label, songs }: { card: HTMLElement; label: HTMLElement; songs: readonly HTMLElement[] }) => (stage: HTMLElement): MusicPlayer => {
  const many = songs.length;
  let last: [p: number, before: number] = [0, 1];
  let playing: number | null = null;
  let tape: Tape = tapeIn(1, 1);
  /** what doesn't move */
  let full: Uint32Array | null = null;
  /** all of it as it starts, and how far out from the reel each px of that is */
  let whole: Uint32Array | null = null;
  let order = new Float32Array(0);
  let furthest = 0;

  const reels = (at: Easel, p: number) => {
    const gone = share(p, FROM, TO);
    [1 - gone, gone].forEach((much, n) => {
      const r = reelOf(tape, much);
      wound(at, tape.hubs[n], tape.hubY, r, tape.k, { within: tape.glass });
      // (a turn takes more tape the more there's on it)
      const turned = ((n ? r - tape.least : tape.most - r) / (1.7 * tape.k)) * -1;
      hub(at, tape.hubs[n], tape.hubY, turned - spin.gone * Math.PI * 2, tape.k);
    });
    shine(at, tape);
  };

  /** the line's wound up as its tape, and then it's drawn round that */
  const arriving = (at: Easel, q: number) => {
    const t = share(q, ...BECOMES.wind);
    if (!t) return;
    const rest = share(q, ...BECOMES.rest);
    if (rest < 1) wound(at, tape.hubs[0], tape.hubY, reelAt(tape, t), tape.k, { round: turnsAt(t) });
    if (!rest || !whole) return;
    const now = at.copy();
    const reach = rest * furthest;
    for (let n = 0; n < now.length; n++) if (order[n] < reach) now[n] = whole[n];
    at.paste(now);
  };

  const main = easelOn(
    stage,
    0,
    (at, p, before) => {
      if (before < 1) return arriving(at, before);
      at.paste(full!);
      reels(at, p);
    },
    (at) => {
      tape = tapeIn(at.w, at.h);
      casing(at, tape);
      shell(at, tape);
      paper(at, tape);
      full = at.copy();
      reels(at, 0);
      whole = at.copy();
      order = new Float32Array(whole.length);
      furthest = 0;
      whole.forEach((colour, n) => {
        if (!colour) return;
        const [x, y] = [n % at.w, Math.floor(n / at.w)];
        const light = ((colour & 255) + ((colour >> 8) & 255) + ((colour >> 16) & 255)) / 3;
        const ragged = [0.1, 0.6, 0.9, 0.3, 0.75, 0.35, 0.2, 0.8][(x % 4) + (y % 2) * 4] * RAGGED;
        order[n] = Math.hypot(x - tape.hubs[0], y - tape.hubY) + ragged + (light > 74 ? 0 : AHEAD) + (inside(tape.case, x, y) ? AFTER : 0);
        furthest = Math.max(furthest, order[n]);
      });
      at.clear();
    },
  );
  const cover = easelOn(stage, 2, (at) => lid(at, tape));
  const spin = spinner(() => main.play(...last));

  /** which song it's got to, and how much of each has been gone over */
  const mark = (p: number, before: number) => {
    const along = share(p, FROM, TO) * many;
    const on = playing ?? Math.min(many - 1, Math.floor(along));
    songs.forEach((song, n) => {
      const swiped = n ? share(along, n, n + OVER) : share(before, 0.93, 1);
      const left = n === many - 1 ? 0 : share(along, n + 1, n + 1 + OVER);
      song.style.setProperty("--swipe", (playing === null ? swiped - left : Number(n === playing)).toFixed(3));
      song.toggleAttribute("data-on", n === on);
    });
  };

  return {
    size(w, h) {
      for (const one of [main, cover]) one.size(w, h);
      cover.play(0, 1);
      const { k, card: paper, rows, spine, label: stuck, glass } = tape;
      const px = (n: number) => `${n * PX}px`;
      const set = (name: string, value: string) => stage.style.setProperty(`--tape-${name}`, value);
      set("k", String(k));
      Object.entries(paper).forEach(([name, n]) => set(`card-${name}`, px(n)));
      set("spine", px(spine));
      set("rows", px(rows.y - paper.y));
      set("row", px(rows.h));
      Object.entries({ ...stuck, h: glass.y - 4 - stuck.y }).forEach(([name, n]) => set(`label-${name}`, px(n)));
    },
    play(p, before, after) {
      last = [p, before];
      main.play(p, before);
      mark(p, before);
      const drawn = before < 1;
      // what's written on them's written once they're there
      label.style.clipPath = drawn ? `inset(0 ${((1 - share(before, 0.85, 0.92)) * 100).toFixed(1)}% 0 0)` : "";
      card.style.clipPath = drawn ? `inset(0 0 ${((1 - share(before, 0.91, 0.985)) * 100).toFixed(1)}% 0)` : "";
      cover.canvas.style.opacity = drawn ? share(before, 0.9, 1).toFixed(3) : "";
      card.inert = after > 0 || before < 1;
    },
    playing(id) {
      const n = songs.findIndex((song) => Number(song.dataset.song) === id);
      playing = n < 0 ? null : n;
      spin.set(playing !== null);
      mark(...last);
    },
    remove() {
      spin.stop();
      for (const one of [main, cover]) one.remove();
    },
  };
};

/** how many times round the line goes as it's wound up */
const LAPS = 5;
/** `t` of the way through that: how far round it's got, in turns, and how big what's
 *  wound is by then. (Its first time round there's only that) */
const turnsAt = (t: number) => LAPS * t;
export const reelAt = (tape: Tape, t: number) => (turnsAt(t) < 1 ? tape.least : reelOf(tape, (turnsAt(t) - 1) / (LAPS - 1)));
