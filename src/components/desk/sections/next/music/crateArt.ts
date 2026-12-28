import type { Track } from "@/lib/playlist";
import { easeInOut, share } from "../../passage/stage";
import { Easel, PX, easelOn } from "../easel";
import { disc, spinner } from "./disc";
import { pixelsOf } from "./Tracks";
import type { MusicPlayer } from "./music";

/**
 * A crate of records. One after another's flipped forward, and the record in
 * whichever's in front slides out of its sleeve and goes round as it's scrolled.
 */

const UP = [0, 0.09] as const;
const [FROM, TO] = [0.09, 0.98];
/** each one's turn: its record comes out, goes back in, and it's flipped */
const OUT = [0.08, 0.32] as const;
const IN = [0.66, 0.82] as const;
const FLIP = [0.8, 1] as const;
export const FRONT = 0.25;
const LABEL = 48;

export const shownAt = (n: number, many: number) => (n === many - 1 ? 1 : FROM + ((n + 0.5) * (TO - FROM)) / many);

export const crate = (parts: { songs: readonly Track[]; sleeves: readonly HTMLElement[]; words: readonly HTMLElement[] }) => (stage: HTMLElement): MusicPlayer => {
  const { songs, sleeves, words } = parts;
  const many = sleeves.length;
  const faces: Uint32Array[] = [];
  let box = { x: 0, y: 0, size: 0 };
  let last = [0, 1];

  const wood = (easel: Easel, back: boolean) => {
    const { w, h } = easel;
    const top = Math.round(h * (1 - FRONT));
    const [l, r] = [Math.round(w * 0.17), Math.round(w * 0.83)];
    if (back) return void easel.box(l + 4, top - 15, r - l - 8, h, "1", "b", "k").rect(l + 4, top - 8, r - l - 8, 1, "c");
    // slats, with gaps between them
    const slats = [top, top + 30, top + 60];
    for (const [n, y] of slats.entries()) {
      easel.rect(l, y + 26, r - l, 4, "0").box(l, y, r - l, 26, "e", "a", "k").rect(l + 1, y + 1, r - l - 2, 1, "b");
      for (let k = 0; k < 3; k++) for (let x = l + 16; x < r - 16; x++) if ((x * 5 + n * 71 + k * 37) % 113 < 74) easel.set(x, y + 7 + k * 6 + (Math.sin(x / 27 + n + k) > 0.5 ? 1 : 0), "c");
    }
    for (const x of [l, r - 13]) {
      easel.box(x, top, 13, h, "c", "a", "k");
      for (const y of slats) easel.rect(x + 3, y + 5, 2, 2, "a").rect(x + 8, y + 18, 2, 2, "a");
    }
    // the hole to lift it by, with its name in it
    const mid = Math.round(w / 2);
    easel.rect(mid - 49, top + 9, 98, 25, "k").rect(mid - 51, top + 11, 102, 21, "k").rect(mid - 49, top + 33, 98, 1, "b");
  };
  const behind = easelOn(stage, 0, (at) => wood(at, true));
  const infront = easelOn(stage, 40, (at) => wood(at, false));

  const front = (p: number) => {
    const along = share(p, FROM, TO) * many;
    const n = Math.min(many - 1, Math.floor(along));
    return { n, t: along - n };
  };
  const record = easelOn(stage, 1, (at, p) => {
    const { n, t } = front(p);
    const out = p < FROM ? 0 : easeInOut(share(t, ...OUT)) * (n === many - 1 ? 1 : 1 - easeInOut(share(t, ...IN)));
    if (out <= 0) return;
    const r = (box.size / PX) * 0.47;
    disc(at, (box.x + box.size / 2) / PX + out * r * 1.34, (box.y + box.size / 2) / PX, r, (t * 2.4 + spin.gone) * Math.PI * 2, faces[n], LABEL);
  });
  const spin = spinner(() => record.play(last[0], last[1]));

  let gone = false;
  songs.forEach((song, n) =>
    pixelsOf(song.artworkUrl, LABEL)
      .then((pixels) => {
        faces[n] = pixels;
        if (!gone && n === front(last[0]).n) record.play(last[0], last[1]);
      })
      .catch(() => {}),
  );

  return {
    size(w, h) {
      for (const one of [behind, infront, record]) one.size(w, h);
      stage.style.setProperty("--front", `${Math.round((h * FRONT) / PX) * PX}px`);
      behind.play(0, 1);
      infront.play(0, 1);
      const sleeve = sleeves[0];
      box = { x: sleeve.offsetLeft, y: sleeve.offsetTop, size: sleeve.offsetWidth };
    },
    play(p, come) {
      last = [p, come];
      const { n, t } = front(p);
      const up = 1 - (1 - share(p, ...UP)) ** 3;
      sleeves.forEach((sleeve, i) => {
        const fell = i < n ? 1 : i === n && n < many - 1 ? easeInOut(share(t, ...FLIP)) : 0;
        const before = Math.max(0, i - n - (n < many - 1 ? easeInOut(share(t, ...FLIP)) : 0));
        sleeve.style.transform = `perspective(2200px) translateY(${((1 - up) * 110 - Math.min(before, 3) * 3).toFixed(2)}%) scale(${(1 - Math.min(before, 3) * 0.035).toFixed(4)}) rotateX(${(-fell * 104).toFixed(2)}deg)`;
        sleeve.style.visibility = fell >= 1 || before > 3 ? "hidden" : "";
        sleeve.style.zIndex = String((many - i) * 2);
        sleeve.style.setProperty("--dim", Math.min(0.8, before * 0.5 + fell * 0.6).toFixed(3));
        sleeve.toggleAttribute("data-seen", i === n && up > 0.8);
        sleeve.inert = i !== n;
        words[i].style.opacity = String(i === n ? up * share(t, 0, 0.12) * (1 - (n < many - 1 ? share(t, 0.86, 1) : 0)) : 0);
        words[i].inert = i !== n;
      });
      // just behind the one in front
      record.canvas.style.zIndex = String((many - n) * 2 - 1);
      record.play(p, come);
    },
    playing: (on) => spin.set(on),
    remove() {
      gone = true;
      spin.stop();
      for (const one of [behind, infront, record]) one.remove();
    },
  };
};
