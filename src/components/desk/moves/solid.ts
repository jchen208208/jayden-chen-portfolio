import { AWAY, down, EYE, FRONT, MIDDLE, small, type Eye, type Spot } from "./camera";
import { drawing, type Model } from "./cubes";
import { begin, type Box, type How } from "./gl";
import { copyLive, GLASS } from "./picture";
import { canvas, COLS, ROWS } from "./room";
import { POST, THINGS, type Slab, type Thing } from "./things";

/**
 * The desk's room as a solid one, drawn from wherever you are in it (`camera.ts`).
 * Square on from the top of the page it's the same picture as ever, pixel for pixel;
 * and then its things have all of their depth (`cubes.ts`).
 *
 * The screens aren't in it: they're the page's own, and it has holes where they are.
 */

type Placed = Pick<Thing, "flat" | "on" | "aside">;
const thingOf = Object.fromEntries(THINGS.map((thing) => [thing.of, thing]));
/** how far down a thing goes to stand on what it's on: they're drawn as if they were all
 *  as far off as each other */
export function falls({ flat, on }: Placed): number {
  if (!on) return 0;
  // (the floor's as far down as it's drawn)
  if (on.of === "floor") return (on.row - EYE) * (1 - small(flat));
  const under = thingOf[on.of];
  return down(on.row, under.flat) + falls(under) - down(on.row, flat);
}
/** where in the room something on a thing is, as it's drawn */
export const spotOf = (thing: Placed, x: number, y: number, z: number, { thick, level }: How): Spot => {
  const k = small(thing.flat);
  return [MIDDLE + (x - MIDDLE) * k + (thing.aside ?? 0) * level, down(y, thing.flat) + falls(thing) * level, thing.flat + (z - thing.flat) * k * thick];
};

/** the screens' glass, and how far out it is: just in from the front of what it's in */
export const PANES = GLASS.map((glass, i) => {
  const thing = thingOf[`screen${i + 1}`];
  return { ...glass, thing, z: (thing.parts[0] as Slab).z[1] - 1 };
});

/** what's lit with nothing of its thing behind it: the lamp's chain and its glow, and
 *  what's being printed */
const LOOSE = [
  { of: "lamp", x: 238, y: 41, w: 15, h: 14, z: 7 },
  { of: "printer", x: 26, y: 100, w: 43, h: 38, z: 39 },
] as const;
/** the notes off the speaker, from the live picture's row `ROWS` on */
const NOTES = { x: 305, y: 45, w: 48, h: 34, z: 24 } as const;

export function solidRoom(models: readonly Model[]) {
  const el = document.createElement("canvas");
  el.className = "mv-solid";
  el.setAttribute("aria-hidden", "true");

  // the edge of the floor, and the holes for the screens
  const floor = drawing();
  floor.face([10, 165, 0], [380, 0, 0], [0, 1, 0], [58, 58, 64, 255], [58, 58, 64, 255], [-1, -1]);
  const holes = PANES.map(({ thing, x, y, w, h, z }) => {
    const to = drawing();
    to.face([x, y, z], [w, 0, 0], [0, h, 0], [0, 0, 0, 0], [0, 0, 0, 255], [-1, -1]);
    return { thing, faces: to.done() };
  });
  const loose = [...LOOSE, { of: "speaker", ...NOTES }].map(({ of, x, y, w, h, z }) => {
    const to = drawing();
    const over = of === "speaker" ? ROWS - y : 0;
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) to.face([i, j, z], [1, 0, 0], [0, 1, 0], [0, 0, 0, 0], [0, 0, 0, 255], [i, j + over]);
    return { thing: thingOf[of], faces: to.done() };
  });

  /* ── what changes ── */
  const [lit, notes] = [canvas(COLS, ROWS), canvas(COLS, ROWS)];
  const shown = canvas(COLS, ROWS + NOTES.h);
  let was = new Uint32Array(0);

  /* ── drawing it ── */
  type Ready = { thing: Placed; draw: () => void };
  let kit: { gl: NonNullable<ReturnType<typeof begin>>; solid: Ready[]; loose: Ready[] } | null = null;
  const start = () => {
    const gl = begin(el);
    kit = gl && {
      gl,
      solid: [
        ...models.map((thing) => ({ thing, draw: gl.faces(thing) })),
        ...holes.map(({ thing, faces }) => ({ thing, draw: gl.faces(faces) })),
        { thing: { flat: 0, on: { row: 165, of: "floor" } }, draw: gl.faces(floor.done()) },
      ],
      loose: loose.map(({ thing, faces }) => ({ thing, draw: gl.faces(faces) })),
    };
    was = new Uint32Array(0);
    return !!kit;
  };
  if (!start()) return null;
  el.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    kit = null;
  });
  el.addEventListener("webglcontextrestored", start);

  return {
    el,
    /** looks at what's lit and moving: whether it's any different */
    look(desk: HTMLElement) {
      copyLive(desk, lit.ctx, notes.ctx);
      const { x, y, w, h } = NOTES;
      shown.ctx.clearRect(0, 0, COLS, ROWS + h);
      shown.ctx.drawImage(lit.el, 0, 0);
      shown.ctx.drawImage(notes.el, x, y, w, h, x, ROWS, w, h);
      const now = new Uint32Array(shown.ctx.getImageData(0, 0, COLS, ROWS + h).data.buffer);
      if (now.length === was.length && now.every((c, i) => c === was[i])) return false;
      was = now;
      kit?.gl.lights(shown.el);
      return true;
    },
    /** the room from `eye`, over a part of the frame. `swivel`: how far the chair's
     *  turned by itself */
    draw(eye: Eye, part: Box, how: How, swivel: number) {
      if (!kit) return;
      const { gl } = kit;
      gl.look(eye, part, how);
      gl.turned(POST.x, POST.z, swivel);
      const all = (some: readonly Ready[]) => {
        for (const { thing, draw } of some) {
          gl.thing(thing.flat, small(thing.flat), falls(thing), thing.aside);
          draw();
        }
      };
      gl.through(false);
      all(kit.solid);
      gl.through(true);
      all(kit.loose);
    },
    remove() {
      kit?.gl.lose();
      kit = null;
      el.remove();
    },
  };
}

/** just the chair, with its top turned `by`: a canvas over `part` of the desk as it's
 *  seen from the top of the page. `thick`: how much of its depth it has */
export function chairAlone(models: readonly Model[], part: Box) {
  const el = document.createElement("canvas");
  const chair = models.find(({ of }) => of === "chair")!;
  const gl = begin(el);
  if (!gl) return null;
  const draw = gl.faces(chair);
  const eye: Eye = { x: MIDDLE, z: FRONT + AWAY, yaw: 0, at: { x: MIDDLE, y: EYE }, lens: AWAY };
  return {
    el,
    turn(by: number, thick: number) {
      gl.look(eye, part, { thick, level: 0 });
      gl.through(false);
      gl.thing(chair.flat, small(chair.flat), 0);
      gl.turned(POST.x, POST.z, by);
      draw();
    },
    remove() {
      gl.lose();
      el.remove();
    },
  };
}
