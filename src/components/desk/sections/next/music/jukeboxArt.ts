import type { Track } from "@/lib/playlist";
import { easeInOut, share } from "../../passage/stage";
import { Easel, PX, easelOn } from "../easel";
import { disc, spinner } from "./disc";
import type { MusicPlayer } from "./music";
import { pixelsOf } from "./Tracks";

/**
 * A jukebox. As it's scrolled its arm goes along the records to the next one,
 * lifts it out, turns it to face the front and it's played, and then it's put
 * back.
 */

const [FROM, TO] = [0.05, 0.98];
/** each song's turn: the arm goes along to it, lifts it, turns it round; and
 *  then all that backwards */
const GO = [0, 0.16] as const;
const LIFT = [0.16, 0.3] as const;
const FACE = [0.28, 0.42] as const;
const AWAY = [0.76, 0.88] as const;
const DOWN = [0.86, 1] as const;
const LABEL = 40;

export const shownAt = (n: number, many: number) => (n === many - 1 ? 1 : FROM + ((n + 0.6) * (TO - FROM)) / many);

export const jukebox = (parts: { songs: readonly Track[]; strips: readonly HTMLElement[] }) => (stage: HTMLElement): MusicPlayer => {
  const { songs, strips } = parts;
  const many = songs.length;
  const faces: Uint32Array[] = [];
  let last: [number, number] = [0, 1];
  /** drawn 300 tall, and as big as the window has room for */
  const place = (w: number, h: number) => {
    const k = Math.min((h - 8) / 292, w / 330);
    return { k, mid: Math.round(w / 2), top: Math.round(h - 292 * k), half: 122 * k };
  };
  let body: Uint32Array | null = null;
  /** how far in from its outline each pixel is, art px of its own */
  const inside = (i: number, j: number, { k, mid, top }: ReturnType<typeof place>) => {
    const [x, y] = [(i + 0.5 - mid) / k, (j + 0.5 - top) / k];
    // round over the top, straight down the sides
    if (y < 122) return 122 - (Math.abs(x) ** 2.5 + Math.abs(122 - y) ** 2.5) ** (1 / 2.5);
    return 122 - Math.abs(x);
  };

  const easel = easelOn(
    stage,
    0,
    (at, p) => {
      const it = place(at.w, at.h);
      const { k, mid, top } = it;
      at.paste(body!);
      const along = share(p, FROM, TO) * many;
      const n = Math.min(many - 1, Math.floor(along));
      const t = p < FROM ? 0 : along - n;
      const stays = n === many - 1;
      // its tubes: light running up them, further the further it's scrolled
      at.shape(mid - it.half, top, it.half * 2, at.h - top, (i, j) => {
        const d = inside(i, j, it);
        if (d < 7 || d > 17) return;
        if (d < 8 || d > 16) return "k";
        const y = (j - top) / k;
        const run = (((y + Math.abs(i - mid) / k) * 0.02 + p * 7 + spin.gone * 1.4) % 1 + 1) % 1;
        const core = Math.abs(d - 11) < 1.4;
        if (y % 58 < 3) return d < 12 ? "a" : "b";
        return run < 0.42 ? (core ? "n" : Easel.dots(i, j, 0.75) ? "x" : "v") : run < 0.6 ? (core ? "x" : "y") : core ? "y" : Easel.dots(i, j, 0.5) ? "z" : "y";
      });

      // the records, edge on in their rack
      const rack = { y: top + 143 * k, gap: 21 * k };
      const slot = (m: number) => mid + (m - (many - 1) / 2) * rack.gap;
      const tall = 17 * k;
      const lifted = easeInOut(share(t, ...LIFT)) * (stays ? 1 : 1 - easeInOut(share(t, ...DOWN)));
      const faced = easeInOut(share(t, ...FACE)) * (stays ? 1 : 1 - easeInOut(share(t, ...AWAY)));
      const seat = top + 82 * k;
      for (let m = 0; m < many; m++) if (m !== n || lifted <= 0) at.rect(slot(m) - 1, rack.y - tall * 2, 3, tall * 2, "a").rect(slot(m), rack.y - tall * 2, 1, tall * 2, "k").rect(slot(m) - 2, rack.y - tall - 3, 5, 6, m <= n ? "x" : "z");
      at.box(mid - (many / 2) * rack.gap - 6, rack.y, many * rack.gap + 12, 5 * k, "b", "a", "k");
      // the arm: along its rail, and down to the one it's got
      const from = Math.max(0, n - 1);
      const armX = Math.round(slot(from) + (slot(n) - slot(from)) * easeInOut(share(t, ...GO)));
      const homeY = rack.y - tall;
      const y = homeY + (seat - homeY) * lifted;
      const x = armX + (mid - armX) * lifted;
      const r = tall + (31 * k - tall) * faced;
      const rail = top + 32 * k;
      at.rect(Math.round(x) - 1, rail, 3, Math.max(0, y - r - rail - 2), "b").rect(Math.round(x) - 1, rail, 1, Math.max(0, y - r - rail - 2), "a");
      at.box(x - 9 * k, rail - 3, 18 * k, 8 * k, "m", "a", "c").rect(Math.round(x) - 1, rail, 3, 3, "x");
      if (lifted > 0) disc(at, x, y, r, (t * 2.2 + spin.gone) * Math.PI * 2, faces[n], LABEL, Math.max(0.05, faced));
      at.box(x - 6 * k, y - r - 5, 12 * k, 6, "a", "a", "b");
      // the needle comes over once it's facing
      const down = share(t, 0.4, 0.48) * (stays ? 1 : 1 - share(t, 0.7, 0.76));
      if (down > 0) {
        const [px, py] = [mid + 62 * k, seat - 26 * k];
        const [nx, ny] = [mid + (62 - 39 * down) * k, seat + (4 + 2 * down) * k];
        for (let s = 0; s <= 1; s += 0.01) at.rect(Math.round(px + (nx - px) * s), Math.round(py + (ny - py) * s), 2, 2, "a");
        at.box(px - 4, py - 4, 9, 9, "m", "a", "c").rect(nx - 2, ny, 5, 4, "x");
      }
      strips.forEach((strip, m) => strip.setAttribute("aria-current", String(m === n && p >= FROM)));
    },
    (at) => {
      const it = place(at.w, at.h);
      const { k, mid, top, half } = it;
      at.clear();
      at.shape(mid - half, top, half * 2, at.h - top, (i, j) => {
        const d = inside(i, j, it);
        if (d < 0) return;
        const lit = i < mid + half * 0.55;
        if (d < 1.2 / k) return lit ? "a" : "b";
        if (d < 7) return "c";
        if (d < 19) return "k";
        return d < 19 + 1.2 / k ? (lit ? "b" : "k") : "e";
      });
      // behind the glass
      const [l, r, t, b] = [mid - 92 * k, mid + 92 * k, top + 24 * k, top + 152 * k];
      at.shape(l, t, r - l, b - t, (i, j) => {
        const d = inside(i, j, it);
        if (d < 24) return;
        if (d < 24 + 1.2 / k || j > b - 2) return j > b - 2 ? "b" : "k";
        const far = Math.hypot((i - mid) / (r - l), (j - top - 82 * k) / (b - t));
        return Easel.dots(i, j, 0.55 - far) ? "z" : Easel.dots(i + 2, j + 1, 1.05 - far * 1.4) ? "s" : "k";
      });
      // the rail its arm runs on
      at.rect(mid - 66 * k, top + 33 * k, 132 * k, 2, "a").rect(mid - 66 * k, top + 33 * k + 2, 132 * k, 1, "k");
      // its name, what's on it, and the front it all comes out of
      at.box(mid - 50 * k, top + 157 * k, 100 * k, 17 * k, "k", "b", "a");
      at.box(mid - 96 * k, top + 178 * k, 192 * k, 58 * k, "1", "k", "b");
      const [gt, gb] = [top + 242 * k, top + 286 * k];
      at.box(mid - 96 * k, gt, 192 * k, gb - gt, "k", "k", "b");
      for (let i = 0; i < 27; i++) {
        const x = mid - 91 * k + (i * 182 * k) / 26.5;
        const drop = Math.abs(i - 13) * 1.1 * k;
        at.rect(x, gt + 3 + drop, 3 * k, gb - gt - 6 - drop, i % 2 ? "c" : "b").rect(x, gt + 3 + drop, 1, gb - gt - 6 - drop, i % 2 ? "b" : "a");
      }
      body = at.copy();
    },
  );
  const spin = spinner(() => easel.play(...last));

  let gone = false;
  songs.forEach((song, n) =>
    pixelsOf(song.artworkUrl, LABEL)
      .then((pixels) => {
        faces[n] = pixels;
        if (!gone) easel.play(...last);
      })
      .catch(() => {}),
  );

  return {
    size(w, h) {
      easel.size(w, h);
      const { k, mid, top } = place(Math.ceil(w / PX), Math.ceil(h / PX));
      for (const [name, value] of Object.entries({ x: mid - 94 * k, y: top + 179 * k, w: 188 * k, h: 56 * k, name: top + 157 * k, "name-h": 17 * k })) stage.style.setProperty(`--juke-${name}`, `${Math.round(value * PX)}px`);
    },
    play(p, come) {
      last = [p, come];
      easel.play(p, come);
    },
    playing: (on) => spin.set(on),
    remove() {
      gone = true;
      spin.stop();
      easel.remove();
    },
  };
};
