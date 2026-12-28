import { easeInOut, share } from "../../passage/stage";
import { Easel, PX, easelOn } from "../easel";
import { spinner } from "./disc";
import { BECOMES, FOLDS, type MusicPlayer, type WayIn } from "./music";
import { casing, hub, lid, paper, reelOf, shell, shine, tapeIn, wound, type Box, type Tape } from "./tapeArt";

/**
 * The cassette, as it's scrolled: its tape's wound from one reel onto the other, and
 * goes from song to song. The one it's got to is gone over in highlighter, on the
 * paper in its case.
 */

/** when the first song's begun and the last's over */
const [FROM, TO] = [0.08, 0.94];
/** how much of a song goes by while it's gone over */
const OVER = 0.3;
export const shownAt = (n: number, many: number) => FROM + ((n + 0.6) * (TO - FROM)) / many;

/** how much bigger the paper is while it's held over its case, px. (`tape`'s in art
 *  px; `held`: 1 over it, and 0 in it) */
export function heldAt({ card: { x, y, w, h } }: Tape, held: number) {
  const size = 1 + 0.1 * held;
  return { x: (x + (w * (1 - size)) / 2) * PX, y: (y + (h * (1 - size)) / 2) * PX, w: w * size * PX, h: h * size * PX };
}

/** how far ahead of the rest its edges are drawn, how ragged that is, and how long
 *  after the cassette the case is, art px */
const [AHEAD, RAGGED, AFTER] = [26, 16, 34];

const inside = ({ x, y, w, h }: Box, i: number, j: number) => i >= x && j >= y && i < x + w && j < y + h;

export const winding = ({ card, label, songs }: { card: HTMLElement; label: HTMLElement; songs: readonly HTMLElement[] }) => (stage: HTMLElement): MusicPlayer => {
  const many = songs.length;
  let last: [p: number, before: number] = [0, 1];
  let way: WayIn = "becomes";
  let playing: number | null = null;
  let tape: Tape = tapeIn(1, 1);
  /** what doesn't move, with the paper in the case and without */
  let [full, empty]: (Uint32Array | null)[] = [null, null];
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
      if (before < 1 && way === "becomes") return arriving(at, before);
      at.paste((before < 1 && before < FOLDS.down[1] ? empty : full)!);
      reels(at, p);
    },
    (at) => {
      tape = tapeIn(at.w, at.h);
      casing(at, tape);
      shell(at, tape);
      empty = at.copy();
      paper(at, tape, tape.card.x, tape.card.y);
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
  /** the paper on its own, for while it's over the case */
  const sheet = easelOn(card, 0, (at) => paper(at, tape, 0, 0));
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
      sheet.size(tape.card.w * PX, tape.card.h * PX);
      for (const one of [sheet, cover]) one.play(0, 1);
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
      const [drawn, folded] = [before < 1 && way === "becomes", before < 1 && way === "folding"];
      // what's written on them's written once they're there
      label.style.clipPath = drawn ? `inset(0 ${((1 - share(before, 0.85, 0.92)) * 100).toFixed(1)}% 0 0)` : "";
      card.style.clipPath = drawn ? `inset(0 0 ${((1 - share(before, 0.91, 0.985)) * 100).toFixed(1)}% 0)` : "";
      cover.canvas.style.opacity = drawn ? share(before, 0.9, 1).toFixed(3) : folded ? share(before, FOLDS.down[0], FOLDS.down[1]).toFixed(3) : "";
      // the map's other side, and that's put down in the case
      const turned = share(before, ...FOLDS.turn);
      const held = 1 - easeInOut(share(before, ...FOLDS.down));
      card.style.visibility = folded && turned < 0.5 ? "hidden" : "";
      card.style.transform = folded && held > 0 ? `scale(${1 + 0.1 * held}) scaleX(${Math.abs(Math.cos(easeInOut(turned) * Math.PI)).toFixed(4)})` : "";
      card.style.zIndex = folded && held > 0 ? "3" : "";
      sheet.canvas.style.display = folded && before < FOLDS.down[1] ? "" : "none";
      card.inert = after > 0 || before < 1;
    },
    playing(id) {
      const n = songs.findIndex((song) => Number(song.dataset.song) === id);
      playing = n < 0 ? null : n;
      spin.set(playing !== null);
      mark(...last);
    },
    arrive(next) {
      if (way === next) return;
      way = next;
      main.play(...last);
    },
    remove() {
      spin.stop();
      for (const one of [main, sheet, cover]) one.remove();
    },
  };
};

/** how many times round the line goes as it's wound up */
export const LAPS = 5;
/** `t` of the way through that: how far round it's got, in turns, and how big what's
 *  wound is by then. (Its first time round there's only that) */
export const turnsAt = (t: number) => LAPS * t;
export const reelAt = (tape: Tape, t: number) => (turnsAt(t) < 1 ? tape.least : reelOf(tape, (turnsAt(t) - 1) / (LAPS - 1)));
