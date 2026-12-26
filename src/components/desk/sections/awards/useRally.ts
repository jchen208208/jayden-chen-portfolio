"use client";

import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import type { AwardObject } from "@/lib/site";
import { AWARD_ART } from "../awardArt";
import { FLAT, pictureOf } from "./balls";
import { flight, type Flight, type Pt, type Stop } from "./flight";
import type { Layout } from "./layouts";

/**
 * The ball on the wall: across it by itself every so often, off a few of the
 * awards, and off more of them when it's served. It's moved by hand, straight
 * on its element, so nothing's rendered while it flies.
 */

/** how long it's quiet between one ball and the next by itself, ms */
const QUIET = 6000;
/** how many can be out at once */
export const BALLS = 3;

/** where the ball comes down on an award, art pixels in its picture */
const CROWNS: Record<AwardObject, Pt> = {
  cups: { x: 40.5, y: 4 },
  cup: { x: 24.5, y: 1 },
  medal: { x: 18.5, y: 3 },
  glass: { x: 14, y: 1 },
  podium: { x: 27.5, y: 11 },
  globe: { x: 24, y: 5 },
  plaque: { x: 19.5, y: 0 },
  haul: { x: 27.5, y: 1 },
  plate: { x: 25.5, y: 0 },
  rosette: { x: 20.5, y: 1 },
  certificate: { x: 20.5, y: 0 },
};

/** where everything on the wall is now, px from its top left */
export function measure(wall: HTMLElement) {
  const home = wall.getBoundingClientRect();
  const from = (r: DOMRect) => ({ x: r.left - home.left, y: r.top - home.top, w: r.width, h: r.height });
  const tops = new Map<string, Stop>();
  for (const el of wall.querySelectorAll<HTMLElement>("[data-award]")) {
    const object = el.dataset.award as AwardObject;
    const art = el.querySelector(".award-art");
    if (!art) continue;
    const at = from(art.getBoundingClientRect());
    const px = at.w / AWARD_ART[object].w;
    tops.set(object, { x: at.x + CROWNS[object].x * px, y: at.y + at.h - (AWARD_ART[object].h - CROWNS[object].y) * px, hit: object });
  }
  for (const el of wall.querySelectorAll<HTMLElement>("[data-part]")) {
    const ground = el.querySelector(".story-part-ground");
    if (!ground) continue;
    const at = from(ground.getBoundingClientRect());
    tops.set(el.dataset.part ?? "", { x: at.x + at.w / 2, y: at.y, hit: el.dataset.part });
  }
  const waiting = wall.querySelector("[data-home]");
  const at = waiting && from(waiting.getBoundingClientRect());
  return {
    tops,
    /** where the ball's served from: under where it waits, or the top of what it comes off */
    waits: at && { x: at.x + at.w / 2, y: at.h > 100 ? at.y + 24 : at.y + at.h },
    /** just out of the window, either side */
    left: -home.left - 40,
    right: document.documentElement.clientWidth - home.left + 40,
    /** how much of it's in the window */
    seen: [-home.top, window.innerHeight - home.top] as const,
  };
}
type Places = ReturnType<typeof measure>;

/** the ball's own way through a layout that has one, a flight for each run */
export function trailOf({ trail }: Layout, { tops, left, right, waits }: Places): Flight[] {
  return (trail ?? []).flatMap((run, i) => {
    const stops = run.flatMap((key) => tops.get(String(key)) ?? []);
    if (!stops.length) return [];
    const [near, far] = i % 2 ? [right, left] : [left, right];
    const last = i === (trail?.length ?? 0) - 1;
    const end = last ? { ...(waits ?? stops[stops.length - 1]), hit: stops[stops.length - 1].hit } : null;
    return [flight({ x: near, y: stops[0].y - 30 }, end ? [...stops.slice(0, -1), end] : [...stops, { x: far, y: stops[stops.length - 1].y - 60 }])];
  });
}

const shuffled = <T,>(all: readonly T[]) => {
  const left = [...all];
  return Array.from(left, () => left.splice(Math.floor(Math.random() * left.length), 1)[0]);
};

/** across the wall off three to five of the awards that can be seen */
function passing({ tops, left, right, seen }: Places): Flight | null {
  const some = shuffled([...tops.values()].filter(({ y }) => y > seen[0] + 40 && y < seen[1] - 60)).slice(0, 3 + Math.floor(Math.random() * 3));
  if (some.length < 2) return null;
  const back = Math.random() < 0.5;
  const stops = some.sort((a, b) => (back ? b.x - a.x : a.x - b.x));
  const [near, far] = back ? [right, left] : [left, right];
  return flight({ x: near, y: stops[0].y - 30 }, [...stops, { x: far, y: stops[stops.length - 1].y + 40 }]);
}

/** off four to six of them, whichever's near next, and home or away */
function served(places: Places, from: Pt, returns: boolean): Flight {
  const left = shuffled([...places.tops.values()].filter(({ hit }) => hit && hit in CROWNS));
  const stops: Stop[] = [];
  let at = from;
  for (let n = 4 + Math.floor(Math.random() * 3); n > 0 && left.length; n--) {
    const near = [...left].sort((a, b) => Math.hypot(a.x - at.x, a.y - at.y) - Math.hypot(b.x - at.x, b.y - at.y)).slice(0, 4);
    const next = near[Math.floor(Math.random() * near.length)];
    left.splice(left.indexOf(next), 1);
    stops.push(next);
    at = next;
  }
  const out = at.x < (places.left + places.right) / 2 ? places.left : places.right;
  return flight(from, [...stops, returns ? from : { x: out, y: at.y + 60 }]);
}

export function useRally(wallRef: RefObject<HTMLElement | null>, layout: Layout, hit: (key: string) => void, on: boolean) {
  // whether the ball that waits is out
  const [away, setAway] = useState(false);
  const serveRef = useRef<() => void>(null);

  useEffect(() => {
    const wall = wallRef.current;
    if (!wall || !on) return;
    const balls = [...wall.querySelectorAll<SVGElement>(".wall-flyer")];
    type Out = { ball: SVGElement; way: Flight; since: number; next: number; then?: () => void };
    let out: Out[] = [];
    let raf = 0;
    let quiet = performance.now();
    let near = false;

    const put = (ball: SVGElement, { x, y, flat, turn }: ReturnType<Flight["at"]>) => {
      const px = ball.clientWidth / 13;
      // on the wall's own pixels
      ball.style.transform = `translate(${Math.round(x / px - 6.5) * px}px, ${Math.round(y / px - 11) * px}px)`;
      const picture = flat ? FLAT : pictureOf(turn);
      [...ball.children].forEach((g, k) => ((g as SVGElement).style.display = k === picture ? "" : "none"));
    };
    const tick = (time: number) => {
      raf = 0;
      const landed: Out[] = [];
      for (const one of out) {
        const t = time - one.since;
        while (one.next < one.way.hits.length && one.way.hits[one.next].ms <= t) hit(one.way.hits[one.next++].hit);
        if (t < one.way.ms) put(one.ball, one.way.at(t));
        else landed.push(one);
      }
      out = out.filter((one) => !landed.includes(one));
      for (const { ball, then } of landed) {
        ball.style.visibility = "";
        then?.();
      }
      quiet = time;
      if (out.length) raf ||= requestAnimationFrame(tick);
    };
    const send = (way: Flight, then?: () => void) => {
      const ball = balls.find((b) => !out.some((one) => one.ball === b));
      if (!ball) return false;
      out.push({ ball, way, since: performance.now(), next: 0, then });
      put(ball, way.at(0));
      ball.style.visibility = "visible";
      raf ||= requestAnimationFrame(tick);
      return true;
    };

    let waitingOut = false;
    const back = () => {
      waitingOut = false;
      setAway(false);
    };
    serveRef.current = () => {
      const places = measure(wall);
      if (!places.waits || (layout.returns && waitingOut)) return;
      if (send(served(places, places.waits, !!layout.returns), layout.returns ? back : undefined) && layout.returns) {
        waitingOut = true;
        setAway(true);
      }
    };

    /** by itself: its own way through if it has one, or any */
    const pass = () => {
      const places = measure(wall);
      if (!layout.trail) {
        const way = passing(places);
        if (way) send(way);
        return;
      }
      const runs = trailOf(layout, places);
      const go = (n: number) => {
        if (n < runs.length) send(runs[n], () => go(n + 1));
        else back();
      };
      waitingOut = true;
      setAway(true);
      go(0);
    };
    const io = new IntersectionObserver(([entry]) => (near = entry.isIntersecting), { threshold: 0.15 });
    io.observe(wall);
    const timer = setInterval(() => {
      const way = wall.closest<HTMLElement>(".passage");
      // (they're there but unseen till the page has got to them)
      const reached = !way?.dataset.pinned || way.hasAttribute("data-arrived");
      if (!near || !reached || document.hidden) quiet = Math.max(quiet, performance.now() - QUIET + 1500);
      else if (!out.length && performance.now() - quiet > QUIET) pass();
    }, 400);

    return () => {
      clearInterval(timer);
      io.disconnect();
      cancelAnimationFrame(raf);
      for (const { ball } of out) ball.style.visibility = "";
      serveRef.current = null;
    };
  }, [wallRef, layout, hit, on]);

  return { serve: useCallback(() => serveRef.current?.(), []), away };
}
