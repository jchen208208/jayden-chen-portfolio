/**
 * A word of the hero name's letters, laid out as what `NameArt` draws: a row of
 * letters, each its drawing and what its hover effect moves, placed in art
 * pixels from the letter's top-left.
 *
 * Imports nothing at runtime beyond the art, so a plain script can load it.
 */

import { CAP, type FxPiece, type LetterArt, type ObjectArt, type Peek } from "./art";
import { BAMBOO_GATE } from "./letters/bambooGate";
import { BOOKSHELF } from "./letters/bookshelf";
import { CANDLE } from "./letters/candle";
import { CANDY_CANE } from "./letters/candyCane";
import { CHEESE } from "./letters/cheese";
import { CPP } from "./letters/cpp";
import { DUMBBELL } from "./letters/dumbbell";
import { EIFFEL_TOWER } from "./letters/eiffelTower";
import { FOUNTAIN_PEN } from "./letters/fountainPen";
import { GIRDERS } from "./letters/girders";
import { LEMON_SLICE } from "./letters/lemonSlice";
import { MARTINI_GLASS } from "./letters/martiniGlass";
import { PIPES } from "./letters/pipes";

/** the words that are drawn, a list of letters for each of their parts */
const WORDS = {
  "Jayden Chen": [
    [CANDY_CANE, EIFFEL_TOWER, MARTINI_GLASS, LEMON_SLICE, BOOKSHELF, PIPES],
    [CPP, DUMBBELL, CHEESE, GIRDERS],
  ],
  "Hi!": [[BAMBOO_GATE, CANDLE, FOUNTAIN_PEN]],
} satisfies Record<string, LetterArt[][]>;
export type Word = keyof typeof WORDS;

/** art px between letters, and between two words */
const LETTER_GAP = 3;
const WORD_GAP = 13;
/** rows kept under the letters' feet */
const FOOT = 2;

type Box = { x: number; y: number; w: number; h: number };
type Sprite = { x: number; y: number; rows: readonly string[] };

export type Peeker = {
  peek: Peek;
  /** where the head may show (it's clipped to these) */
  area: Box[];
  /** the head's top-left while it's hidden — it rises from there */
  hidden: { x: number; y: number };
  /** the head with its eyes shut: only the pixels that change */
  blink: string[];
  paws: Sprite[];
};

/** a piece of a hover effect as drawn, with the custom properties its CSS
 *  runs on: `--o` its place in its run, `--n` the run's length */
export type ScenePiece = FxPiece & { vars: Record<string, string | number> };
/** a letter's hover effect, laid out (`Fx`, `Garnish` in art.ts):
 *  custom properties for its slot, the `group` of letters that play it
 *  together, for `ms`, and how many places (`FxPiece.spot`) it picks one
 *  of each time it plays */
export type SceneFx = {
  name: string;
  /** pieces over the letter's face, and behind it */
  over: ScenePiece[];
  under: ScenePiece[];
  vars: Record<string, string | number>;
  play: { group: string; ms: number; spots: number };
};

export type SceneLetter = {
  /** its left edge along the name, and its width */
  x: number;
  w: number;
  /** where its drawing starts: left of its edge, if some of it hangs out */
  artX: number;
  art: ObjectArt;
  peeker?: Peeker;
  fx?: SceneFx;
  /** everything drawn for it, as a box round the letter */
  box: Box;
};

export type Scene = {
  letters: SceneLetter[];
  /** the letters' run, art px */
  width: number;
  /** rows above the letters' tops, and below their feet, that the art uses */
  head: number;
  foot: number;
};

function grow(box: Box, x: number, y: number, rows: readonly string[]): Box {
  const w = rows[0]?.length ?? 0;
  const x0 = Math.min(box.x, x);
  const y0 = Math.min(box.y, y);
  const x1 = Math.max(box.x + box.w, x + w);
  const y1 = Math.max(box.y + box.h, y + rows.length);
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}

/** where the head's top-left sits with `shown` rows of it past its edge */
const headAt = (p: Peek, shown: number) => ({ x: p.at, y: p.edge - shown });

/** the top row of `face` at column `x` (its foot if the column's empty) */
function topOf(face: readonly string[], x: number) {
  const y = face.findIndex((row) => (row[x] ?? ".") !== ".");
  return y < 0 ? face.length : y;
}

/** where a creature may show: every column's stretch above both the letter's
 *  outline and `edge`, from `reachUp` rows above the letter */
function shownArea(p: Peek, face: readonly string[], reachUp: number): Box[] {
  const w = face[0].length;
  const head = p.critter.head[0].length;
  const out: Box[] = [];
  for (let x = Math.min(0, p.at) - 1; x < Math.max(w, p.at + head) + 1; x++) {
    const stop = Math.min(p.edge, x >= 0 && x < w ? topOf(face, x) : p.edge);
    if (stop > -reachUp) out.push({ x, y: -reachUp, w: 1, h: stop + reachUp });
  }
  return out;
}

/** its two paws when it's up, each settled onto the letter's outline where it
 *  lands, the top row a pixel above it */
function pawsOf(p: Peek, face: readonly string[]): Sprite[] {
  const rows = p.critter.paws;
  const w = rows[0].length;
  const half = Math.floor(w / 2);
  return [
    [0, half],
    [half, w],
  ].map(([a, b]) => {
    let land = Infinity;
    for (let c = a; c < b; c++) {
      if (rows.some((r) => r[c] !== ".")) land = Math.min(land, topOf(face, p.at + c));
    }
    return { x: p.at + a, y: land - 1, rows: rows.map((r) => r.slice(a, b)) };
  });
}

/** its head with its eyes shut, only the pixels that change */
function blinkRows(peek: Peek): string[] {
  const { head, blink } = peek.critter;
  return head.map((open, y) => {
    const row = blink.rows[y - blink.from];
    return row ? [...row].map((l, x) => (l === open[x] ? "." : l)).join("") : ".".repeat(open.length);
  });
}

/** a creature hiding behind `face`, laid out to peek over it */
function peekerOf(peek: Peek, face: readonly string[]): Peeker {
  return {
    peek,
    area: shownArea(peek, face, 30),
    hidden: headAt(peek, 0),
    blink: blinkRows(peek),
    paws: pawsOf(peek, face),
  };
}

/** pieces with their place in their run, and the run's length — a run
 *  being the pieces of one kind */
const lay = (pieces: readonly FxPiece[] = []): ScenePiece[] =>
  pieces.map((p) => ({
    ...p,
    vars: { "--o": p.order ?? 0, "--n": pieces.filter((q) => q.kind === p.kind).length, ...p.vars },
  }));

/** `piece`, with a gap wherever `face` (the letter it's on) has an edge
 *  pixel — one beside an empty one — so the letter's edge cuts into it and
 *  the rest of it shows over the letter */
function cutBy(piece: FxPiece, face: readonly string[]): FxPiece {
  const on = (x: number, y: number) => (face[y]?.[x] ?? ".") !== ".";
  const edge = (x: number, y: number) =>
    on(x, y) && (!on(x - 1, y) || !on(x + 1, y) || !on(x, y - 1) || !on(x, y + 1));
  const cut = (rows: readonly string[]) =>
    rows.map((row, j) => [...row].map((c, i) => (edge(piece.x + i, piece.y + j) ? "." : c)).join(""));
  return { ...piece, rows: cut(piece.rows), lit: cut(piece.lit) };
}

/** each letter's hover effect, laid out. A garnish pairs with the letter
 *  before when that has a perch and an effect of its own: hovering either
 *  plays both, on one clock — the garnish lands (`--land`), the other's
 *  effect plays, and as it starts putting itself back (`--pour`) the
 *  garnish flies home. Turned a quarter anticlockwise and shrunk, the
 *  garnish's left edge (turning on its middle) lands along its piece's
 *  foot. */
function fxOf(chosen: LetterArt[], letters: { x: number }[]): (SceneFx | undefined)[] {
  const out: (SceneFx | undefined)[] = chosen.map((c, i) => {
    const fx = c.fx;
    if (!fx) return undefined;
    return {
      name: fx.name,
      over: lay(fx.over),
      under: lay(fx.under),
      vars: { "--land": "0ms", "--pour": `${fx.ms}ms` },
      play: {
        group: `fx${i}`,
        ms: fx.ms + fx.back,
        spots: Math.max(0, ...[...(fx.under ?? []), ...(fx.over ?? [])].map((p) => (p.spot ?? -1) + 1)),
      },
    };
  });
  chosen.forEach((c, i) => {
    const garnish = c.garnish;
    const host = chosen[i - 1];
    const hostFx = out[i - 1];
    if (!garnish || !host?.fx || !host.perch || !hostFx) return;
    const piece = cutBy({ ...garnish.piece, ...host.perch }, host.art.rows);
    const w = piece.lit[0].length;
    const h = piece.lit.length;
    const vars = { "--land": `${garnish.lands}ms`, "--pour": `${garnish.lands + host.fx.ms}ms` };
    const play = {
      ...hostFx.play,
      ms: garnish.lands + host.fx.ms + Math.max(host.fx.back, garnish.back),
    };
    out[i - 1] = { ...hostFx, over: [...hostFx.over, ...lay([piece])], vars, play };
    out[i] = {
      name: garnish.name,
      over: [],
      under: [],
      vars: {
        ...vars,
        "--tx": letters[i - 1].x - letters[i].x + piece.x + w / 2,
        "--ty": piece.y + h - CAP / 2,
        "--s": w / CAP,
      },
      play,
    };
  });
  return out;
}

function build(word: Word): Scene {
  const letters: Omit<SceneLetter, "box" | "peeker" | "fx">[] = [];
  let width = 0;
  WORDS[word].forEach((part: LetterArt[], n) => {
    part.forEach(({ art, hang = 0 }, i) => {
      if (i) width += LETTER_GAP;
      else if (n) width += WORD_GAP;
      // its width leaves out the art that hangs past its left edge
      const w = art.rows[0].length - hang;
      letters.push({ x: width, w, artX: -hang, art });
      width += w;
    });
  });
  const chosen: LetterArt[] = WORDS[word].flat();
  const fx = fxOf(chosen, letters);

  let head = 0;
  let foot = FOOT;
  const placed = letters.map((l, i) => {
    const { peek } = chosen[i];
    const peeker = peek && peekerOf(peek, l.art.rows);
    let box = grow({ x: 0, y: 0, w: l.w, h: CAP }, l.artX, 0, l.art.rows);
    for (const p of [...(fx[i]?.under ?? []), ...(fx[i]?.over ?? [])]) box = grow(box, p.x, p.y, p.lit);
    if (peeker) {
      const up = headAt(peeker.peek, peeker.peek.up);
      box = grow(box, up.x, up.y, peeker.peek.critter.head);
      for (const p of peeker.paws) box = grow(box, p.x, p.y, p.rows);
    }
    head = Math.max(head, -box.y);
    foot = Math.max(foot, box.y + box.h - CAP);
    return { ...l, peeker, fx: fx[i], box };
  });
  return { letters: placed, width, head, foot };
}

const cache = new Map<Word, Scene>();

/** a word's layout, worked out once */
export function sceneFor(word: Word): Scene {
  let s = cache.get(word);
  if (!s) {
    s = build(word);
    cache.set(word, s);
  }
  return s;
}
