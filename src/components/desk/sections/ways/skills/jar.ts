import type { Body } from "matter-js";
import { easeInOut, packed, parse, share, type Raster } from "../../passage/stage";
import { DESK_GREYS } from "../../../pixel/palette";
import { Film, breathe, makeWorld, matter } from "./physics";
import { still, tossed, type SkillsWay, type Spot, type Stage } from "./show";

/**
 * The jar: it comes down into the window full of stickers, tips over, and they
 * pour out, bounce off each other and pile up along the bottom. Then the pile's
 * given a shake, and one group after another is tossed up to its own name.
 */

/** how big a sticker is till it's tossed: further off, and small enough for the
 *  jar */
const SMALL = 0.6;
/** the jar, px in a big window: across its body and its mouth, and how tall */
const JAR = { w: 300, mouth: 232, h: 352, shoulder: 46, wall: 40 };

/** when each thing happens, ms */
const DOWN = 650;
const TIP = [760, 1500] as const;
/** right over, for whatever's left in it */
const OVER = [1900, 2500] as const;
const AWAY = [2650, 3250] as const;
/** the pile's shaken (twice), and then they're off: a group after another, and
 *  one sticker after another */
const SHAKES = [4050, 4270] as const;
const OFF = 4480;
const [GROUP, NEXT, TOSS] = [430, 42, 620];

type Pose = { x: number; y: number; turn: number };

/** where the jar is */
function poseOf(t: number, { w, h, scale }: Stage): Pose {
  const tall = JAR.h * scale;
  const [rest, out] = [h * 0.41, -tall];
  const turn = easeInOut(share(t, ...TIP)) * 2.05 + easeInOut(share(t, ...OVER)) * 0.85 - easeInOut(share(t, ...AWAY)) * 0.6;
  // shaken as it's emptied
  const rattle = Math.sin((t - TIP[1]) / 34) * share(t, TIP[1], TIP[1] + 120) * (1 - share(t, OVER[1] - 100, OVER[1]));
  const down = 1 - (1 - share(t, 0, DOWN)) ** 3;
  const up = share(t, ...AWAY) ** 2;
  return {
    // (so that it's its mouth that's in the middle)
    x: w / 2 - Math.sin(Math.min(turn, Math.PI / 2)) * tall * 0.58 - up * tall * 0.4,
    y: out + (rest - out) * (down - up * 1.35) + rattle * 7 * scale,
    turn: turn + rattle * 0.035,
  };
}

export const jar: SkillsWay = async (stage) => {
  const m = await matter();
  const { stickers, scale, mat } = stage;
  const world = makeWorld(m, stage, SMALL);
  const { engine, bodies, rnd } = world;
  const all = engine.world;

  // the window's sides and the mat's edge
  const fixed = { isStatic: true, friction: 1, frictionStatic: 2, restitution: 0.05 };
  const [mx, my] = [(mat.left + mat.right) / 2, mat.bottom + 100];
  m.Composite.add(all, [
    m.Bodies.rectangle(mx, my, stage.w * 2, 200, fixed),
    m.Bodies.rectangle(mat.left - 100, stage.h / 2, 200, stage.h * 4, fixed),
    m.Bodies.rectangle(mat.right + 100, stage.h / 2, 200, stage.h * 4, fixed),
  ]);

  // the jar's own: each piece where it is from the jar's middle, and its turn
  const [w, tall, mouth, shoulder, wall] = [JAR.w, JAR.h, JAR.mouth, JAR.shoulder, JAR.wall].map((n) => n * scale);
  const slant = Math.atan2((w - mouth) / 2, shoulder);
  const pieces: { body: Body; x: number; y: number; turn: number }[] = [];
  const piece = (x: number, y: number, pw: number, ph: number, turn = 0) =>
    pieces.push({ body: m.Bodies.rectangle(0, 0, pw, ph, { isStatic: true, friction: 0.04, frictionStatic: 0.05, restitution: 0.1 }), x, y, turn });
  piece(0, tall / 2 + wall / 2, w + wall * 2, wall);
  for (const side of [-1, 1]) {
    piece(side * (w / 2 + wall / 2), shoulder * 0.75, wall, tall - shoulder * 1.5);
    piece(side * ((w + mouth) / 4 + wall / 2), -tall / 2 + shoulder, wall, shoulder * 1.3, side * -slant);
    piece(side * (mouth / 2 + wall / 2), -tall / 2 + shoulder * 0.2, wall, shoulder * 0.8);
  }
  const carry = (pose: Pose, moving: boolean) => {
    const [c, s] = [Math.cos(pose.turn), Math.sin(pose.turn)];
    for (const { body, x, y, turn } of pieces) {
      // (0.20's typings don't know that it can be told to keep its speed)
      (m.Body.setPosition as (b: Body, at: { x: number; y: number }, moving?: boolean) => void)(body, { x: pose.x + x * c - y * s, y: pose.y + x * s + y * c }, moving);
      (m.Body.setAngle as (b: Body, a: number, moving?: boolean) => void)(body, pose.turn + turn, moving);
    }
  };
  m.Composite.add(all, pieces.map(({ body }) => body));

  // filled, out of sight: the big ones first, and the long one last, end on
  const start = poseOf(0, stage);
  carry(start, false);
  // (down a chute, so that they all go in)
  const chute = [-1, 1].map((side) => m.Bodies.rectangle(start.x + side * (mouth / 2 + 50), start.y - tall / 2 - 1000, 100, 2000, { isStatic: true, friction: 0 }));
  m.Composite.add(all, chute);
  const order = bodies.map((_, i) => i).sort((a, b) => stickers[b].w * stickers[b].h - stickers[a].w * stickers[a].h);
  const long = order.findIndex((i) => stickers[i].w > stickers[i].h * 4);
  if (long >= 0) order.push(...order.splice(long, 1));
  for (const i of order) {
    const onEnd = stickers[i].w > stickers[i].h * 4;
    m.Body.setPosition(bodies[i], { x: start.x + (rnd() - 0.5) * mouth * 0.3, y: start.y - tall / 2 - 30 * scale });
    m.Body.setAngle(bodies[i], onEnd ? 1.35 : (rnd() - 0.5) * 1.4);
    m.Body.setVelocity(bodies[i], { x: 0, y: 6 });
    m.Composite.add(all, bodies[i]);
    for (let f = 0; f < 12; f++) world.frame();
    await breathe();
  }
  // pressed down till none of them's sticking out
  for (let f = 0; f < 90; f++) {
    if (f % 30 === 0) for (const body of bodies) m.Body.setVelocity(body, { x: (rnd() - 0.5) * 5, y: 5 });
    world.frame();
  }
  m.Composite.remove(all, chute);

  // and now for real, already on their way down with it
  const speed = (poseOf(1, stage).y - start.y) * (1000 / 60);
  for (const body of bodies) m.Body.setVelocity(body, { x: 0, y: speed });

  const film = new Film();
  // one group after another, whichever of it's highest in the pile first
  const leaves = new Map<number, number>();
  const landed = [0, 1, 2].map((g) => OFF + g * GROUP + TOSS * 0.9);
  const flying = new Map<number, { from: Spot; since: number }>();
  const last = OFF + 2 * GROUP + TOSS + NEXT * Math.max(...[0, 1, 2].map((g) => stickers.filter(({ group }) => group === g).length));
  let t = 0;
  let shaken = 0;
  let gone = false;
  while (t <= last + 60) {
    let within = t;
    world.frame((ms) => {
      within += ms;
      if (!gone) carry(poseOf(within, stage), true);
    });
    t = within;
    if (!gone && t > AWAY[1]) {
      m.Composite.remove(all, pieces.map(({ body }) => body));
      gone = true;
    }
    while (shaken < SHAKES.length && t >= SHAKES[shaken]) {
      shaken++;
      for (const body of bodies) {
        m.Body.setVelocity(body, { x: (rnd() - 0.5) * 7 * scale, y: -(4 + rnd() * 4.5) * scale });
        m.Body.setAngularVelocity(body, (rnd() - 0.5) * 0.16);
      }
    }
    if (!leaves.size && t >= OFF - 20)
      for (const g of [0, 1, 2])
        bodies
          .map((_, i) => i)
          .filter((i) => stickers[i].group === g)
          .sort((a, b) => bodies[a].position.y - bodies[b].position.y)
          .forEach((i, n) => leaves.set(i, OFF + g * GROUP + n * NEXT));
    for (const [i, at] of leaves) if (t >= at && !flying.has(i)) flying.set(i, { from: world.lift(i), since: at });
    film.add(
      bodies.map((_, i) => {
        const toss = flying.get(i);
        return toss ? tossed(toss.from, stickers[i], (t - toss.since) / TOSS, 90 * scale) : world.spot(i);
      }),
    );
    if (film.lasts % 500 < 17) await breathe();
  }
  film.add(stickers.map(still));

  return {
    lasts: film.lasts,
    at: (at) => film.at(at),
    named: landed,
    over: (at, raster) => at < AWAY[1] && drawJar(raster, poseOf(at, stage), stage),
  };
};

/* ── what it looks like ────────────────────────────────────────────────────── */

const glass = (hex: string, alpha: number) => ((packed(parse(hex)) & 0xffffff) | (Math.round(alpha * 255) << 24)) >>> 0;
const { a: RIM, m: MID, b: DIM, c: FAINT } = DESK_GREYS;
const INKS = { rim: glass("#e8e8ee", 1), mid: glass(MID, 1), dim: glass(DIM, 1), edge: glass(RIM, 0.5), body: glass("#ffffff", 0.07), shine: glass("#ffffff", 0.4), glint: glass("#ffffff", 0.75), lip: glass(FAINT, 1) };

/** the jar in glass, in front of what's in it. Every pixel's asked for afresh
 *  wherever it's got to, so it's turned without its pixels turning */
function drawJar({ w: rw, h: rh, pixels }: Raster, { x, y, turn }: Pose, { px, scale }: Stage) {
  const k = scale / px;
  const [half, neck, tall, shoulder] = [(JAR.w / 2) * k, (JAR.mouth / 2) * k, JAR.h * k, JAR.shoulder * k];
  const [cx, cy] = [x / px, y / px];
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  const lip = 7 * (scale > 0.8 ? 1 : 0.8);
  const round = 14 * k * 2;
  const reach = Math.ceil(Math.hypot(half, tall / 2)) + 4;
  /** how wide it is each side of its middle, `v` down from its top */
  const wide = (v: number) => {
    if (v < lip) return neck + 3;
    if (v < shoulder * 0.55) return neck;
    if (v < shoulder * 1.5) return neck + (half - neck) * easeInOut((v - shoulder * 0.55) / (shoulder * 0.95));
    if (v > tall - round) return half - round + Math.sqrt(Math.max(0, round ** 2 - (v - tall + round) ** 2));
    return half;
  };
  for (let j = Math.max(0, Math.floor(cy - reach)); j < Math.min(rh, cy + reach); j++)
    for (let i = Math.max(0, Math.floor(cx - reach)); i < Math.min(rw, cx + reach); i++) {
      const [dx, dy] = [i + 0.5 - cx, j + 0.5 - cy];
      const u = dx * c + dy * s;
      const v = -dx * s + dy * c + tall / 2;
      if (v < 0 || v > tall) continue;
      const in_ = Math.min(wide(v) - Math.abs(u), tall - v);
      if (in_ < 0) continue;
      // which way that bit of its edge faces: the light's from the upper left
      const [nu, nv] = tall - v < wide(v) - Math.abs(u) ? [0, 1] : [Math.sign(u), 0];
      const lit = -(nu * c - nv * s) - (nu * s + nv * c) > 0;
      let ink = INKS.body;
      if (v < lip) ink = v < 1.4 || in_ < 1.4 ? (lit || v < 1.4 ? INKS.rim : INKS.mid) : v > lip - 1.4 ? INKS.dim : INKS.edge;
      else if (in_ < 1.4) ink = lit ? INKS.rim : INKS.mid;
      else if (in_ < 2.6) ink = INKS.edge;
      else if (v > shoulder * 1.7 && v < tall * 0.8 && u > -half + 6 && u < -half + 9.5) ink = v < tall * 0.3 ? INKS.glint : INKS.shine;
      else if (v > shoulder * 1.9 && v < tall * 0.55 && u > half - 8 && u < half - 6.4) ink = INKS.shine;
      pixels[j * rw + i] = ink;
    }
}
