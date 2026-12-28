import type { Body } from "matter-js";
import { easeInOut, share } from "../../passage/stage";
import { easelFor } from "./art";
import { Film, breathe, makeWorld, matter } from "./physics";
import { still, tossed, type SkillsWay, type Spot } from "./show";

/**
 * The sorter: a board of pegs with three trays under it, one to a group. The
 * stickers are dropped in at the top one after another, and knock their way
 * down from peg to peg (each lights as it's hit) into the tray that's theirs.
 * Then a tray at a time's emptied out over its group's name.
 */

const SMALL = 0.64;
/** pegs: how far apart and how big, px in a big window */
const PEG = { across: 158, down: 104, r: 14 };
const TRAY = 170;
/** when each thing happens, ms */
const IN = 520;
const [FIRST, EVERY] = [420, 105];
/** any that's not down by now goes past whatever's in its way */
const STUCK = 2300;
/** and they're let settle this long, but not for ever */
const [SETTLED, LATEST] = [200, 6200];
const [GROUP, NEXT, TOSS] = [430, 42, 620];
/** how long a peg's lit once it's hit */
const LIT = 260;

/** what they knock against: the walls, the pegs, and once they're down there,
 *  each other */
const [WALLS, PEGS, STICKERS, BETWEEN] = [0x0001, 0x0002, 0x0004, 0x0008];

export const sorter: SkillsWay = async (stage) => {
  const m = await matter();
  const { stickers, scale, mat, names, px } = stage;
  const { engine, bodies, rnd, ...world } = makeWorld(m, stage, SMALL, 11);
  const all = engine.world;
  const [cx, floor] = [(mat.left + mat.right) / 2, mat.bottom];
  const tray = TRAY * scale;

  // three trays the same size, in the order the groups' names are across
  const across = [0, 1, 2].sort((a, b) => names[a].x - names[b].x);
  const walls = [0, 1, 2, 3].map((n) => mat.left + ((mat.right - mat.left) * n) / 3);
  const trayOf = (group: number) => across.indexOf(group);
  const fixed = { isStatic: true, friction: 0.4, restitution: 0.1 };
  m.Composite.add(all, [
    m.Bodies.rectangle(cx, floor + 100, stage.w * 2, 200, { ...fixed, friction: 1 }),
    m.Bodies.rectangle(mat.left - 100, stage.h / 2, 200, stage.h * 4, fixed),
    m.Bodies.rectangle(mat.right + 100, stage.h / 2, 200, stage.h * 4, fixed),
    ...walls.slice(1, 3).map((x) => m.Bodies.rectangle(x, floor - tray / 2, px * 3, tray, { ...fixed, collisionFilter: { category: BETWEEN } })),
  ]);

  // the pegs, every other row half a step along
  const pegs: { body: Body; x: number; y: number; hits: number[] }[] = [];
  const top = mat.top + 128 * scale;
  const rows = Math.max(3, Math.floor((floor - tray - 58 * scale - top) / (PEG.down * scale)) + 1);
  for (let j = 0; j < rows; j++) {
    const y = top + j * PEG.down * scale;
    const half = Math.floor((mat.right - mat.left) / 2 / (PEG.across * scale));
    for (let i = -half; i <= half; i++) {
      const x = cx + (i + (j % 2 ? 0.5 : 0)) * PEG.across * scale;
      if (x > mat.right - 30 * scale || x < mat.left + 30 * scale) continue;
      pegs.push({ body: m.Bodies.circle(x, y, PEG.r * scale, { isStatic: true, restitution: 0.55, friction: 0.02, frictionStatic: 0, collisionFilter: { category: PEGS } }), x, y, hits: [] });
    }
  }
  m.Composite.add(all, pegs.map(({ body }) => body));
  const pegOf = new Map(pegs.map((peg) => [peg.body.id, peg]));
  let t = 0;
  m.Events.on(engine, "collisionStart", ({ pairs }) => {
    for (const { bodyA, bodyB } of pairs) (pegOf.get(bodyA.id) ?? pegOf.get(bodyB.id))?.hits.push(t);
  });

  // one from each group in turn
  const nth = new Map<number, number>();
  const order = stickers
    .map(({ group }, i) => {
      const n = nth.get(group) ?? 0;
      nth.set(group, n + 1);
      return { i, at: n + trayOf(group) / 3 };
    })
    .sort((a, b) => a.at - b.at)
    .map(({ i }) => i);
  const drops = new Map(order.map((i, n) => [i, FIRST + n * EVERY]));
  const aim = stickers.map(({ group }) => (walls[trayOf(group)] + walls[trayOf(group) + 1]) / 2 + (rnd() - 0.5) * (walls[1] - walls[0]) * 0.56);
  // when the first tray's emptied: once they're all down
  let off = Infinity;
  let last = Infinity;
  let since = 0;
  const above = -90 * scale;
  bodies.forEach((body, i) => {
    body.collisionFilter = { group: 0, category: STICKERS, mask: WALLS | PEGS };
    body.friction = 0.25;
    body.restitution = 0.32;
    m.Body.setPosition(body, { x: cx + (aim[i] - cx) * 0.3 + (rnd() - 0.5) * 120 * scale, y: above });
    m.Body.setAngle(body, (rnd() - 0.5) * (stickers[i].w > stickers[i].h * 3 ? 2.4 : 1.2));
  });

  const film = new Film();
  const leaves = new Map<number, number>();
  const flying = new Map<number, { from: Spot; since: number }>();
  const inside = new Set<number>();
  while (t <= last + 60) {
    for (const [i, at] of drops)
      if (t >= at && !inside.has(i)) {
        inside.add(i);
        m.Body.setVelocity(bodies[i], { x: (aim[i] - cx) * 0.0035, y: 5 * scale });
        m.Composite.add(all, bodies[i]);
      }
    world.frame(() => {
      for (const i of inside) {
        if (flying.has(i)) continue;
        const body = bodies[i];
        // each leans towards its own tray, more the lower it's got
        const deep = share(body.position.y, top, floor - tray);
        const away = aim[i] - body.position.x;
        const wanted = Math.max(-1, Math.min(1, away / (170 * scale))) * (2.5 + 9 * deep) * scale;
        // (one that's come down in another's isn't stopped by what's between them)
        const [l, r] = [walls[trayOf(stickers[i].group)], walls[trayOf(stickers[i].group) + 1]];
        const home = body.position.x > l && body.position.x < r;
        if (!home || body.position.y < floor - tray * 0.6) m.Body.applyForce(body, body.position, { x: (wanted - body.velocity.x) * body.mass * (0.00012 + 0.0005 * deep), y: 0 });
        const low = body.position.y > floor - tray * 1.02;
        body.collisionFilter.mask = low ? WALLS | (home ? STICKERS | BETWEEN : 0) : t > drops.get(i)! + STUCK ? WALLS : WALLS | PEGS;
      }
    });
    t += 1000 / 60;
    if (off === Infinity) {
      const down = inside.size === bodies.length && bodies.every(({ position, speed }) => position.y > floor - tray * 0.95 && speed < 1.6 * scale);
      since = down ? since || t : 0;
      if ((since && t > since + SETTLED) || t > LATEST) {
        off = t + 40;
        last = off + 2 * GROUP + TOSS + NEXT * Math.max(...nth.values());
      }
    }
    if (!leaves.size && t >= off - 20)
      for (const g of [0, 1, 2])
        bodies
          .map((_, i) => i)
          .filter((i) => stickers[i].group === g)
          .sort((a, b) => bodies[a].position.y - bodies[b].position.y)
          .forEach((i, n) => leaves.set(i, off + trayOf(g) * GROUP + n * NEXT));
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
    named: [0, 1, 2].map((g) => off + trayOf(g) * GROUP + TOSS * 0.9),
    under(at, raster) {
      const easel = easelFor(raster);
      // the pegs grow in a row at a time, and shrink away once they're done with
      const out = share(at, off - 500, off + 100);
      for (const { x, y, hits } of pegs) {
        const row = (y - top) / Math.max(1, floor - tray - top);
        const grown = easeInOut(share(at, row * 260, row * 260 + 260)) * (1 - easeInOut(share(out, row * 0.5, row * 0.5 + 0.5)));
        const r = (PEG.r * scale * grown) / px;
        if (r < 0.6) continue;
        const since = Math.min(...hits.map((hit) => (at >= hit ? at - hit : Infinity)));
        const lit = since < LIT;
        const [mx, my] = [x / px, y / px];
        easel.shape(mx - r - 3, my - r - 3, r * 2 + 7, r * 2 + 7, (i, j) => {
          const [dx, dy] = [i + 0.5 - mx, j + 0.5 - my];
          const d = Math.hypot(dx, dy);
          if (d > r) return lit && since < LIT * 0.6 && d > r + 1 && d < r + 2.2 && "y";
          if (lit) return d < r - 1.4 ? "n" : "x";
          return d > r - 1 ? (dx + dy < 0 ? "a" : "c") : dx + dy < -r * 0.45 ? "a" : dx + dy < r * 0.5 ? "m" : "b";
        });
      }
      // the trays, up from the bottom, and down again once they're empty
      const up = easeInOut(share(at, 0, IN)) * (1 - easeInOut(share(at, off + 2 * GROUP + 150, off + 2 * GROUP + 560)));
      if (up <= 0) return;
      const y = (floor + (1 - up) * (tray + 60)) / px;
      const [l, r] = [mat.left / px, mat.right / px];
      easel.box(l - 2, y, r - l + 4, 5, "b", "a", "c").rect(l - 2, y + 5, r - l + 4, 1, "k");
      walls.forEach((x, n) => {
        const tall = tray / px;
        const at_ = Math.round(x / px) - (n === 3 ? 0 : n ? 1 : 2);
        easel.box(at_, y - tall, 3, tall, "b", "a", "c").rect(at_ - 1, y - tall - 2, 5, 3, "m");
      });
    },
  };
};
