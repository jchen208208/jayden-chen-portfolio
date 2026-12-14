/**
 * "Falling sand": grains poured into each gutter from a few streams along its
 * top, piling into dunes — highest out at the screen's edge, where the
 * biggest stream pours. Each grain falls straight down, or slips down to one
 * side, or settles; that's the whole rule, and dunes come out of it.
 *
 * The grains are the hero name's mix: mostly the light's shades, about one
 * in five a grey. Each stream changes its shade every so often, so the dunes
 * build up in bands, like sand poured into a bottle.
 *
 * No React or DOM here, so a script can run it to a settled pile.
 */

import { textClear, type Area } from "./common";

/** a grain's shade, by number (0 is no grain): the light's five, pale →
 *  bronze, then three greys */
export const SHADE_LETTERS = ["", "v", "w", "x", "y", "z", "a", "m", "b"] as const;
/** how often each shade is picked for a band (the greys about a fifth) */
const BAND_WEIGHTS = [0, 0.5, 1, 2, 3, 3, 0.6, 1, 1.4];
/** how many grains a band runs to, about, and the chance a grain strays a
 *  shade either way from its band's */
const BAND_GRAINS = 70;
const STRAY = 0.25;

/** the share of the gutter the grains fill, all told, and how that's split
 *  between the streams — from the screen's edge in — with where each pours
 *  (its share of the way in) and how many grains a frame */
const FILL = 0.22;
const STREAMS = [
  { at: 0.12, share: 0.5, rate: 2 },
  { at: 0.36, share: 0.3, rate: 1 },
  { at: 0.62, share: 0.2, rate: 1 },
];
/** the pointer kicks grains within this far (cells) up and away */
const KICK = 3;

type Rnd = () => number;

function pickShade(rnd: Rnd) {
  const total = BAND_WEIGHTS.reduce((s, w) => s + w, 0);
  let t = rnd() * total;
  for (let i = 1; i < BAND_WEIGHTS.length; i++) if ((t -= BAND_WEIGHTS[i]) < 0) return i;
  return 3;
}

export class SandBox {
  readonly cells: Uint8Array;
  /** the columns grains can be in: clear of the text */
  readonly x0: number;
  readonly x1: number;
  private streams: { x: number; left: number; rate: number; band: number; banded: number }[] = [];
  private flip = false;

  constructor(
    readonly area: Area,
    private readonly rnd: Rnd,
  ) {
    const { cols, rows, side } = area;
    this.cells = new Uint8Array(cols * rows);
    this.x0 = side === "left" ? 0 : textClear(area);
    this.x1 = side === "left" ? cols - 1 - textClear(area) : cols - 1;
  }

  /** empties the gutter and readies the streams to pour again */
  reset() {
    this.cells.fill(0);
    const width = this.x1 - this.x0 + 1;
    const budget = Math.round(width * this.area.rows * FILL);
    this.streams = STREAMS.map((s) => {
      const off = Math.round(s.at * (width - 1));
      return {
        x: this.area.side === "left" ? this.x0 + off : this.x1 - off,
        left: Math.round(budget * s.share),
        rate: s.rate,
        band: pickShade(this.rnd),
        banded: 0,
      };
    });
  }

  get pouring() {
    return this.streams.some((s) => s.left > 0);
  }

  private at(x: number, y: number) {
    return this.cells[y * this.area.cols + x];
  }
  private set(x: number, y: number, v: number) {
    this.cells[y * this.area.cols + x] = v;
  }
  private free(x: number, y: number) {
    return x >= this.x0 && x <= this.x1 && y >= 0 && y < this.area.rows && this.at(x, y) === 0;
  }

  /** each stream lets go of its next grains at the top */
  pour() {
    for (const s of this.streams) {
      for (let k = 0; k < s.rate && s.left > 0; k++) {
        const x = s.x + Math.round((this.rnd() - 0.5) * 2);
        if (!this.free(x, 0)) continue;
        if (++s.banded > BAND_GRAINS * (0.6 + this.rnd() * 0.8)) {
          let next = s.band;
          while (next === s.band) next = pickShade(this.rnd);
          s.band = next;
          s.banded = 0;
        }
        let shade = s.band;
        if (this.rnd() < STRAY) shade = Math.min(SHADE_LETTERS.length - 1, Math.max(1, shade + (this.rnd() < 0.5 ? -1 : 1)));
        this.set(x, 0, shade);
        s.left--;
      }
    }
  }

  /** one tick: every grain falls, or slips to a side, or stays; returns how
   *  many moved */
  step() {
    const { rows } = this.area;
    let moved = 0;
    this.flip = !this.flip;
    for (let y = rows - 2; y >= 0; y--) {
      for (let i = 0; i <= this.x1 - this.x0; i++) {
        const x = this.flip ? this.x0 + i : this.x1 - i;
        const g = this.at(x, y);
        if (!g) continue;
        let to = -1;
        if (this.free(x, y + 1)) to = x;
        else {
          const d = this.rnd() < 0.5 ? -1 : 1;
          if (this.free(x + d, y + 1)) to = x + d;
          else if (this.free(x - d, y + 1)) to = x - d;
        }
        if (to < 0) continue;
        this.set(x, y, 0);
        this.set(to, y + 1, g);
        moved++;
      }
    }
    return moved;
  }

  /** the pointer at (px, py), in cells: grains near it are thrown up and away */
  kick(px: number, py: number) {
    let thrown = 0;
    for (let y = Math.floor(py - KICK); y <= py + KICK; y++) {
      for (let x = Math.floor(px - KICK); x <= px + KICK; x++) {
        if (x < this.x0 || x > this.x1 || y < 0 || y >= this.area.rows) continue;
        const g = this.at(x, y);
        if (!g) continue;
        const dx = x - px;
        const dy = y - py;
        const d = Math.hypot(dx, dy);
        if (d > KICK) continue;
        const away = d < 0.01 ? (this.rnd() < 0.5 ? -1 : 1) : dx / d;
        const tx = Math.round(x + away * (KICK + 1 + this.rnd() * 3));
        const ty = Math.round(y - KICK - 1 - this.rnd() * 4);
        if (!this.free(tx, ty)) continue;
        this.set(x, y, 0);
        this.set(tx, ty, g);
        thrown++;
      }
    }
    return thrown;
  }

  /** pours everything and lets it all settle, at once (reduced motion) */
  settle() {
    this.reset();
    for (let i = 0; i < 20000 && (this.pouring || i < 10); i++) {
      this.pour();
      if (!this.step() && !this.pouring) break;
    }
    for (let i = 0; i < 400 && this.step(); i++);
  }
}
