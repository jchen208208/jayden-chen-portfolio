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
import { candidateFor, listFor, type Candidate, type FxPiece } from "./objects2";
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

/** a piece of a hover effect as drawn, with the custom properties its CSS
 *  runs on: `--o` its place in its run, `--n` the run's length */
export type ScenePiece = FxPiece & { vars: Record<string, string | number> };
/** a letter's hover effect, laid out (`Fx`, `Garnish` in objects2.ts):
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
  char: string;
  /** its left edge along the name, and its width */
  x: number;
  w: number;
  layers: Layer[];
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
    for (const p of [...(l.fx?.under ?? []), ...(l.fx?.over ?? [])]) box = grow(box, p.x, p.y, p.lit);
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
function fxOf(chosen: (Candidate | undefined)[], letters: { x: number }[]): (SceneFx | undefined)[] {
  const out: (SceneFx | undefined)[] = chosen.map((c, i) => {
    const fx = c?.fx;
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
    const garnish = c?.garnish;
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

function objects2Scene(text: string, picks: Picks): Scene {
  const list = listFor(text);
  const chosen = list.map((_, i) => candidateFor(i, picks[i], list));
  // a letter's width leaves out the art that hangs past its left edge
  const { letters, width } = spell(text, (c, i) => {
    const pick = chosen[i];
    return pick ? pick.art.rows.map((r) => r.slice(pick.hang ?? 0)) : letter(c);
  });
  const fx = fxOf(chosen, letters);
  return finish(
    letters.map((l, i) => {
      const art = chosen[i]?.art;
      const peek = chosen[i]?.peek;
      const x = -(chosen[i]?.hang ?? 0);
      return {
        char: l.char,
        x: l.x,
        w: l.w,
        layers: art
          ? [
              { kind: "face" as const, rows: art.rows, x, y: 0, order: 0 },
              { kind: "lit" as const, rows: art.lit, x, y: 0, order: 0 },
            ]
          : [{ kind: "face" as const, rows: l.rows, x: 0, y: 0, order: 0 }],
        peeker: peek && peekerOf({ index: i, side: "top", ...peek }, l.rows),
        fx: fx[i],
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
