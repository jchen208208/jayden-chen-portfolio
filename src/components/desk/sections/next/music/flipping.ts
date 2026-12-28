import type { Track } from "@/lib/playlist";
import { easeInOut, share } from "../../passage/stage";
import { type Easel, PX, easelOn } from "../easel";
import { TURNS, disc, spinner } from "./disc";
import { BECOMES, FOLDS, type MusicPlayer, type WayIn } from "./music";
import { crateIn, front, inside, sleeve, type Crate } from "./crateArt";
import { pixelsOf } from "./Tracks";

/**
 * The crate of records, as it's scrolled: the one in front has its record out,
 * going round. That goes back in, its sleeve's tipped forward out of the way, and
 * the next one's comes out.
 */

/** going from one to the next's in the middle of its share of the way, and takes
 *  this much of it */
const CHANGE = 0.1;
/** and when's what in that */
const IN = [0, 0.34] as const;
const TIP = [0.27, 0.72] as const;
const OUT = [0.64, 1] as const;
/** px each way of what's printed on a record */
const LABEL = 48;
/** how many times it's turned for each one */
const ROUND = 1.6;

export const shownAt = (n: number, many: number) => (n + 0.5) / many;

/** where a sleeve's held before it's put in, px: over the crate's front */
export function heldAt({ k, lip, sleeve: { x, y, size } }: Crate) {
  return { x: x * PX, y: Math.round(y - (y + size - lip) - 5 * k) * PX, w: size * PX, h: size * PX };
}

type Parts = { songs: readonly Track[]; words: readonly HTMLElement[]; cover: HTMLButtonElement; name: HTMLElement; reduced: boolean; away(): void };

export const flipping = ({ songs, words, cover, name, reduced, away }: Parts) => (stage: HTMLElement): MusicPlayer => {
  const many = songs.length;
  let last: [p: number, before: number] = [0, 1];
  let way: WayIn = "becomes";
  let playing: number | null = null;
  let crate: Crate = crateIn(1, 1);
  const [faces, labels]: Uint32Array[][] = [[], []];

  /** which one's in front, and how far it is to the next one's being there */
  const now = (p: number) => {
    const n = Math.min(many - 1, Math.max(0, Math.floor((p - CHANGE / 2) * many + 1e-9)));
    return { n, t: n < many - 1 ? share(p, (n + 1) / many - CHANGE / 2, (n + 1) / many + CHANGE / 2) : 0 };
  };

  /** `lift`: how far up from its place the first one's sleeve is, and `wide`, how
   *  much of it's seen. `down`: how far under its place the crate is */
  const draw = (at: Easel, p: number, { out = 1, lift = 0, wide = 1, down = 0, groove = 0, dim = 0 } = {}) => {
    const { sleeve: own, record, behind, done, lip } = crate;
    const { n, t } = now(p);
    const tip = easeInOut(share(t, ...TIP));
    const goes = t < 0.5 ? 1 - easeInOut(share(t, ...IN)) : easeInOut(share(t, ...OUT));
    const whose = t < 0.5 ? n : n + 1;
    const deep = own.y + own.size - lip;
    const [y, inFront] = [own.y + down, lip + down + 2];
    /** how tall each looks: those that've been gone through are on their fronts, one
     *  behind another */
    const flat = (i: number) => (deep + done * (i + 1)) / own.size;
    if (down < at.h) inside(at, crate, down);
    for (let i = many - 1; i >= 0; i--) {
      const depth = i - n - tip;
      if (i === whose && goes * out > 0) {
        const x = record.x - (1 - goes * out) * record.out;
        const cut = groove ? { turns: groove, ink: dim < 1 ? ["x", "y", "z", "b"][Math.floor(dim * 4)] : undefined, label: share(groove, TURNS - 0.9, TURNS) } : undefined;
        disc(at, x, record.y, record.r, (p * many * ROUND + spin.gone) * Math.PI * 2, labels[i], LABEL, cut);
      }
      if (i === 0 && lift) sleeve(at, own.x, own.y - lift, own.size, faces[0], { wide });
      else if (i > n) sleeve(at, own.x, y - Math.round(behind * depth), own.size, faces[i], { dark: 0.5 * Math.min(1, depth), upTo: depth >= 1 && i - 1 > n ? y : inFront });
      else if (i === n) sleeve(at, own.x, y, own.size, faces[i], { tall: 1 + (flat(i) - 1) * tip, dark: 0.5 * tip, upTo: inFront });
      else sleeve(at, own.x, y, own.size, faces[i], { tall: flat(i), dark: 0.5, upTo: inFront });
    }
    if (down < at.h) front(at, crate, down);
  };

  const under = (q: number) => Math.round((1 - easeInOut(share(q, ...BECOMES.rest))) * (window.innerHeight / PX - crate.sleeve.y + crate.behind * many));

  const easel = easelOn(stage, 0, (at, p, before) => {
    if (before >= 1) return draw(at, p);
    if (way === "becomes") {
      const groove = share(before, ...BECOMES.wind) * TURNS;
      if (groove > 0) draw(at, 0, { groove, dim: share(before, BECOMES.rest[0], 0.93), down: under(before) });
      return;
    }
    const turned = easeInOut(share(before, ...FOLDS.turn));
    const held = 1 - easeInOut(share(before, ...FOLDS.down));
    draw(at, 0, { out: share(before, ...FOLDS.rest), lift: Math.max(turned < 1 ? 1 : 0, Math.round((crate.sleeve.y - heldAt(crate).y / PX) * held)), wide: turned < 0.5 ? 0 : Math.abs(Math.cos(turned * Math.PI)) });
  });
  const spin = spinner(() => easel.play(...last));

  let gone = false;
  /** the covers, as many pixels each way as they're drawn */
  const load = (many: number, into: Uint32Array[]) =>
    songs.forEach((song, n) =>
      pixelsOf(song.artworkUrl, many)
        .then((pixels) => {
          if (gone || (into === faces && many !== crate.sleeve.size)) return;
          into[n] = pixels;
          easel.play(...last);
        })
        .catch(() => {}),
    );
  load(LABEL, labels);

  return {
    size(w, h) {
      easel.size(w, h);
      const before = crate.sleeve.size;
      crate = crateIn(Math.ceil(w / PX), Math.ceil(h / PX));
      if (crate.sleeve.size !== before) {
        faces.length = 0;
        load(crate.sleeve.size, faces);
      }
      const { k, tall, x, w: wide, lip, foot, sleeve: own } = crate;
      stage.toggleAttribute("data-tall", tall);
      stage.style.setProperty("--crate-k", String(k));
      for (const [key, n] of Object.entries({ x, w: wide, lip, foot, top: own.y, "sleeve-x": own.x, size: own.size })) stage.style.setProperty(`--crate-${key}`, `${n * PX}px`);
    },
    play(p, before, after) {
      last = [p, before];
      easel.play(p, before);
      const { n, t } = now(p);
      const here = before < 1 ? share(before, 0.92, 1) : 1;
      const shown = t < 0.5 ? n : n + 1;
      words.forEach((one, i) => {
        const seen = i === shown ? here * (t < 0.5 ? 1 - share(t, 0, 0.26) : share(t, 0.72, 1)) : 0;
        one.style.opacity = String(seen);
        one.inert = !reduced && (seen < 0.5 || before < 1 || after > 0);
      });
      name.style.transform = before < 1 && way === "becomes" ? `translateY(${under(before) * PX}px)` : "";
      cover.dataset.song = String(songs[shown].id);
      cover.style.visibility = before < 1 || t > 0 ? "hidden" : "";
      // (put away, it stops)
      if (playing !== null && songs[shown].id !== playing) away();
    },
    playing(id) {
      playing = id;
      spin.set(id !== null);
    },
    arrive(next) {
      if (way === next) return;
      way = next;
      easel.play(...last);
    },
    remove() {
      gone = true;
      spin.stop();
      easel.remove();
    },
  };
};
