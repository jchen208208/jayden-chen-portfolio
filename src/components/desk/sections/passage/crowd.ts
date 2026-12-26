import { BOARD, BUNTING, ROWS, drawBoard, reachOf, standing } from "./people";
import { BETWEEN, IN_FRONT, addLayer, packed, painter, share, type Box, type Inks, type Way } from "./stage";

/**
 * The film's audience comes up in front of it, three rows of people cheering
 * (`people.ts`), and the page goes on down past them: under the board they
 * stand on are the awards.
 *
 * The board's what one background changes to the other behind. It goes up the
 * window a little faster than the page scrolls, being nearer than it, and
 * the awards are cut to below it. The two rows further back go slower, so
 * they start out high above the front one and sink behind it; the awards
 * come up slowest of all, and are in their place as the board leaves.
 *
 * Everyone bobs up and down between two drawings as the page scrolls, each in
 * their own time, and stands still when it does.
 */

/** how far (px) the page scrolls between someone's ups and downs */
const BEAT = 84;
/** for each row, px over the front one's feet with the board halfway up the
 *  window, and how much more or less that is at its bottom and top */
const OVER = [170, 75, 0];
const SINKS = [200, 110, 0];
/** how far down the awards start, of the window's height */
const RISES = 0.24;

export const crowd: Way = {
  screens: 1.5,
  begin({ layers, awards }) {
    const rows = ROWS.map((row, i) => ({ ...row, canvas: addLayer(layers, i < ROWS.length - 1 ? BETWEEN : IN_FRONT), shown: "" }));
    const board = addLayer(layers, IN_FRONT);
    let inks: Inks = {};
    let box: Box | null = null;
    // px in from the stage's left edge the layers start: a little outside it
    let left = 0;

    /** everyone, as they've been drawn so far in this light */
    let drawn = new Map<string, { picture: HTMLCanvasElement; foot: { x: number; y: number } }>();
    const personAt = (row: number, i: number, up: boolean) => {
      const key = `${row} ${i} ${up}`;
      let person = drawn.get(key);
      if (!person) {
        const { w, h, cells, foot } = standing(row, i, up);
        const picture = document.createElement("canvas");
        picture.width = w;
        picture.height = h;
        const ctx = picture.getContext("2d");
        if (ctx) {
          const image = ctx.createImageData(w, h);
          const pixels = new Uint32Array(image.data.buffer);
          const ink = new Uint32Array(128);
          for (const [letter, rgb] of Object.entries(inks)) ink[letter.charCodeAt(0)] = packed(rgb);
          cells.forEach((cell, k) => (pixels[k] = ink[cell]));
          ctx.putImageData(image, 0, 0);
        }
        drawn.set(key, (person = { picture, foot }));
      }
      return person;
    };

    /** how many stand either side of the middle one */
    const either = (row: number) => Math.ceil((box?.w ?? 0) / (box?.px ?? 1) / 2 / ROWS[row].gap) + 1;

    /** a row as it is with the page scrolled `went` px, if that's changed */
    const drawRow = (row: number, went: number) => {
      const { canvas, gap } = rows[row];
      const many = either(row);
      const ups = Array.from({ length: many * 2 + 1 }, (_, k) => Math.floor(went / BEAT + ((k * 0.618) % 1) * 2) % 2);
      const now = ups.join("");
      if (now === rows[row].shown) return;
      rows[row].shown = now;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      const ground = reachOf(row);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (canvas.height > ground) {
        // the step it stands on
        const paint = painter(ctx, inks);
        paint(0, ground, canvas.width, canvas.height - ground, "k");
        paint(0, ground, canvas.width, 1, "b");
      }
      const mid = Math.round(canvas.width / 2);
      ups.forEach((up, k) => {
        const { picture, foot } = personAt(row, k - many, up === 1);
        ctx.drawImage(picture, mid + (k - many) * gap - foot.x, ground - 1 - foot.y);
      });
    };

    const size = (canvas: HTMLCanvasElement, w: number, h: number, px: number) => {
      canvas.width = w;
      canvas.height = h;
      canvas.style.width = `${w * px}px`;
      canvas.style.height = `${h * px}px`;
    };

    const lay = ({ w, px }: Box) => {
      const across = Math.ceil(w / px) + 2;
      left = Math.round((w - across * px) / 2);
      const unit = px / 3;
      rows.forEach((row, i) => {
        // each step runs down behind the row in front, however far apart they get
        const step = i < rows.length - 1 ? Math.ceil(((OVER[i] + SINKS[i] - OVER[i + 1] - SINKS[i + 1]) * unit) / px) + 4 : 0;
        size(row.canvas, across, reachOf(i) + step, px);
        row.shown = "";
      });
      size(board, across, BOARD + BUNTING, px);
      const ctx = board.getContext("2d");
      if (ctx) drawBoard(painter(ctx, inks), across);
    };

    const play = (p: number) => {
      const on = p > 0 && p < 1;
      for (const canvas of [...rows.map((row) => row.canvas), board]) canvas.style.visibility = on ? "visible" : "hidden";
      if (!box || !on) {
        awards.style.clipPath = "";
        return { film: p <= 0, awards: p >= 1 };
      }
      const { h, px, runway, reel } = box;
      const unit = px / 3;

      // where the front row's feet are: from everything still below the
      // window to the bunting gone out of its top
      const tallest = Math.max(...rows.map((_, i) => (OVER[i] + SINKS[i]) * unit + reachOf(i) * px));
      const gone = (BOARD + BUNTING) * px;
      const feet = h + tallest - p * (h + tallest + gone);
      const from = Math.min(1, (feet - h / 2) / (h / 2));
      rows.forEach((row, i) => {
        drawRow(i, p * runway);
        const y = feet - (OVER[i] + SINKS[i] * from) * unit - reachOf(i) * px;
        row.canvas.style.transform = `translate3d(${left}px, ${Math.round(y)}px, 0)`;
      });
      board.style.transform = `translate3d(${left}px, ${Math.round(feet)}px, 0)`;

      // the awards, from behind the board down
      const cut = feet + (BOARD * px) / 2;
      const enters = (tallest + (BOARD * px) / 2) / (h + tallest + gone);
      const down = (1 - share(p, enters, 1)) * h * RISES;
      awards.style.clipPath = `inset(${Math.max(0, Math.round(cut))}px 0 0 0)`;
      return { film: cut > reel.top, awards: cut < h, moved: `translateY(${down.toFixed(1)}px)` };
    };

    return {
      *ready(to, light) {
        if (light !== inks) drawn = new Map();
        inks = light;
        box = to;
        lay(to);
        for (let row = 0; row < rows.length; row++)
          for (let i = -either(row); i <= either(row); i++) {
            yield;
            personAt(row, i, false);
            personAt(row, i, true);
          }
      },
      play,
      remove() {
        awards.style.clipPath = "";
        layers.replaceChildren();
      },
    };
  },
};
