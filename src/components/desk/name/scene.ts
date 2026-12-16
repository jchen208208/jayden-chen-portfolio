/**
 * The hero name's three designs on trial, each laid out as what `NameArt`
 * draws: a row of letters, every one a stack of layers (its face, then what
 * grows on it or lights up), placed in art pixels from the letter's top-left.
 *
 * Imports nothing at runtime beyond the art, so a plain script can load it.
 */

import { forestGround, forestName, GRASS } from "./forest";
import { CAP, letter, spell } from "./letters";
import { OBJECTS } from "./objects";
import { candidateFor, OBJECTS2 } from "./objects2";
import { headAt, pawsOf, PEEKS, shownArea, type Peek, type Sprite } from "./peekers";

export type Design = "objects" | "objects2" | "forest" | "critters";
/** Objects 2: which candidate each letter is showing, by letter index */
export type Picks = Readonly<Record<number, string>>;
export type Entrance = "sprout" | "hop";

export type Layer = {
  kind: "face" | "lit" | "vine" | "shroom" | "moss" | "fungus";
  rows: readonly string[];
  x: number;
  y: number;
  /** its place in the order things appear after the letter lands */
  order: number;
};

type Box = { x: number; y: number; w: number; h: number };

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

export type SceneLetter = {
  char: string;
  /** its left edge along the name, and its width */
  x: number;
  w: number;
  layers: Layer[];
  peeker?: Peeker;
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
  /** the ground the letters stand on, from the first letter's top-left */
  ground: { rows: readonly string[]; x: number; y: number; grass: boolean };
};

function grow(box: Box, x: number, y: number, rows: readonly string[]): Box {
  const w = rows[0]?.length ?? 0;
  const x0 = Math.min(box.x, x);
  const y0 = Math.min(box.y, y);
  const x1 = Math.max(box.x + box.w, x + w);
  const y1 = Math.max(box.y + box.h, y + rows.length);
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}

function blinkRows(peek: Peek): string[] {
  const { head, blink } = peek.critter;
  return head.map((open, y) => {
    const row = blink.rows[y - blink.from];
    return row ? [...row].map((l, x) => (l === open[x] ? "." : l)).join("") : ".".repeat(open.length);
  });
}

function finish(letters: Omit<SceneLetter, "box">[], width: number, grass: boolean): Scene {
  let head = 0;
  let foot = 1;
  const out = letters.map((l) => {
    let box: Box = { x: 0, y: 0, w: l.w, h: CAP };
    for (const layer of l.layers) box = grow(box, layer.x, layer.y, layer.rows);
    if (l.peeker) {
      const { peek } = l.peeker;
      const up = headAt(peek, peek.up);
      box = grow(box, up.x, up.y, peek.critter.head);
      for (const p of l.peeker.paws) box = grow(box, p.x, p.y, p.rows);
    }
    head = Math.max(head, -box.y);
    foot = Math.max(foot, box.y + box.h - CAP);
    return { ...l, box };
  });
  const ground = grass
    ? { rows: forestGround(width + 12), x: -6, y: CAP - GRASS, grass }
    : { rows: ["b".repeat(width + 8), "c".repeat(width + 8)], x: -4, y: CAP, grass };
  foot = Math.max(foot, ground.y + ground.rows.length - CAP);
  return { letters: out, width, head, foot, ground };
}

function objectsScene(text: string): Scene {
  const { letters, width } = spell(text, (_c, i) => OBJECTS[i].rows);
  return finish(
    letters.map((l, i) => ({
      char: l.char,
      x: l.x,
      w: l.w,
      layers: [
        { kind: "face", rows: l.rows, x: 0, y: 0, order: 0 },
        { kind: "lit", rows: OBJECTS[i].lit, x: 0, y: 0, order: 0 },
      ],
    })),
    width,
    false,
  );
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

function objects2Scene(text: string, picks: Picks): Scene {
  const chosen = OBJECTS2.map((_, i) => candidateFor(i, picks[i]));
  const { letters, width } = spell(text, (c, i) => chosen[i]?.art.rows ?? letter(c));
  return finish(
    letters.map((l, i) => {
      const art = chosen[i]?.art;
      const peek = chosen[i]?.peek;
      return {
        char: l.char,
        x: l.x,
        w: l.w,
        layers: [
          { kind: "face" as const, rows: l.rows, x: 0, y: 0, order: 0 },
          ...(art ? [{ kind: "lit" as const, rows: art.lit, x: 0, y: 0, order: 0 }] : []),
        ],
        peeker: peek && peekerOf({ index: i, side: "top", ...peek }, l.rows),
      };
    }),
    width,
    false,
  );
}

function forestScene(text: string): Scene {
  const { letters, width } = forestName(text);
  // moss and fungus first, so a vine climbing past is drawn over them
  const rank = { moss: 0, fungus: 1, vine: 2, shroom: 3 } as const;
  return finish(
    letters.map((l) => ({
      char: l.char,
      x: l.x,
      w: l.w,
      layers: [
        { kind: "face" as const, rows: l.rows, x: 0, y: 0, order: 0 },
        ...[...l.extras].sort((a, b) => rank[a.kind] - rank[b.kind]),
      ],
    })),
    width,
    true,
  );
}

function crittersScene(text: string): Scene {
  const { letters, width } = spell(text);
  return finish(
    letters.map((l, i) => {
      const face = letter(l.char);
      const peek = PEEKS.find((p) => p.index === i);
      return {
        char: l.char,
        x: l.x,
        w: l.w,
        layers: [{ kind: "face" as const, rows: face, x: 0, y: 0, order: 0 }],
        peeker: peek && peekerOf(peek, face),
      };
    }),
    width,
    false,
  );
}

const BUILD: Record<Design, (text: string, picks: Picks) => Scene> = {
  objects: objectsScene,
  objects2: objects2Scene,
  forest: forestScene,
  critters: crittersScene,
};

const cache = new Map<string, Scene>();

/** a design's layout for `text`, worked out once */
export function sceneFor(design: Design, text: string, picks: Picks = {}): Scene {
  const key = `${design}:${text}:${design === "objects2" ? JSON.stringify(picks) : ""}`;
  let s = cache.get(key);
  if (!s) {
    s = BUILD[design](text, picks);
    cache.set(key, s);
  }
  return s;
}
