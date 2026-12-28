"use client";

import { useEffect, useRef } from "react";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { PROJECTS } from "@/lib/site";
import { PX, type Easel } from "../next/easel";
import { NextLink, NextWords, hrefOf } from "./Foot";
import { UNLIT, paper } from "./paint";
import { THINGS, type Spot, type Thing } from "./things";
import { put } from "./things/thing";
import type { Sheet } from "./things/kit";
import { turn, useArrival, useChange, type Move } from "./turn";
import "./nextProject.css";

/**
 * The next project as a thing of its own, beside the name, that
 * comes up from the window's foot and stands on that. It has a small move
 * for the mouse, and pressed, it does something to the page, and the next one's
 * there (`things/`).
 */

/** a canvas over the whole window, its pixels in line with the thing's own */
function overWindow(thing: HTMLCanvasElement, { top = 0, side = 0 }: Thing) {
  const at = thing.getBoundingClientRect();
  const [x, y] = [at.left % PX, at.top % PX].map((n) => (n > 0 ? n - PX : n));
  const [w, h] = [Math.ceil((innerWidth - x) / PX), Math.ceil((innerHeight - y) / PX)];
  const on: Spot = {
    w,
    h,
    x: Math.round((at.left - x) / PX) + side,
    y: Math.round((at.top - y) / PX) + top,
    px: (n) => x + n * PX,
    py: (n) => y + n * PX,
    wide: innerWidth,
    tall: innerHeight,
  };
  return {
    on,
    /** puts it there, painted with that */
    open(paint: (easel: Easel) => void) {
      const canvas = document.createElement("canvas");
      canvas.className = "next-over";
      canvas.setAttribute("aria-hidden", "true");
      canvas.style.left = `${x}px`;
      canvas.style.top = `${y}px`;
      const { again, stop } = paper(canvas, w, h, paint);
      document.body.append(canvas);
      return {
        again,
        remove() {
          stop();
          canvas.remove();
        },
      };
    },
  };
}

/** a thing that turns into what's at the top of its page: it goes up there, and
 *  gets as big as that */
function becoming(on: Spot, { el, whole }: NonNullable<Thing["becomes"]>, after: number) {
  const NAME = "next-thing";
  const from = { x: on.px(on.x + whole.x), y: on.py(on.y + whole.y), w: whole.w * PX };
  let to: HTMLElement | null = null;
  let is = new DOMRect();
  return {
    arrived() {
      to = document.querySelector<HTMLElement>(el);
      if (!to) return;
      is = to.getBoundingClientRect();
      to.style.setProperty("view-transition-name", NAME);
    },
    pages: (): Move[] => [
      {
        on: `::view-transition-group(${NAME})`,
        ms: after,
        frames: Array.from({ length: 37 }, (_, n) => {
          const t = n / 36;
          const u = t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2;
          // (up first, and round to its place, with a lean)
          const across = u ** 1.5;
          const size = from.w / is.width + (1 - from.w / is.width) * u;
          return {
            offset: t,
            transformOrigin: "0 0",
            transform: `translate(${from.x + (is.left - from.x) * across}px, ${from.y + (is.top - from.y) * u}px) scale(${size})`,
          };
        }),
      },
    ],
    done: () => to?.style.removeProperty("view-transition-name"),
  };
}

/** the least there is between a name and its thing, and between that and the window's
 *  own side, art pixels */
const [GAP, CLEAR] = [16, 8];
/** the name's sizes, px, and the most lines it's on: the first that it fits at. (Its
 *  pixels are 3px, 2.5px or 2px) */
const [SIZES, LINES] = [[56, 56 * (5 / 6), 56 * (2 / 3)], 2];

/** where it is: the name starts where the page's pictures do, and the thing's middle is
 *  where they end. It's on the window's foot, which the page's own column doesn't get
 *  to */
function placed(section: HTMLElement, { w, h, top = 0, side = 0, up = 0, middle = w / 2 }: Thing) {
  const [stage, link, words, name] = [".next-stage", ".next-link", ".next-words", ".next-name"].map((one) => section.querySelector<HTMLElement>(one)!);
  const canvas = stage.querySelector("canvas")!;
  const column = stage.offsetParent as HTMLElement | null;
  const frame = column?.parentElement;
  if (!column || !frame) return;
  const [left, all] = [frame.getBoundingClientRect().left, frame.clientWidth];
  const foot = parseFloat(getComputedStyle(column).paddingBottom);
  // (the section's as wide as the pictures are. All of the thing stays in the window)
  const pictures = section.getBoundingClientRect();
  const x = Math.round(Math.min(pictures.right - left - middle * PX, all - (CLEAR + w) * PX));
  // the name's as big as it can be on that many lines, in the room that leaves
  words.style.maxWidth = `${Math.max(300, x - GAP * PX - (pictures.left - left))}px`;
  for (const size of SIZES) {
    name.style.setProperty("--size", `${size}px`);
    if (Math.round(name.offsetHeight / parseFloat(getComputedStyle(name).lineHeight)) <= LINES) break;
  }
  Object.assign(stage.style, { left: `${left - column.getBoundingClientRect().left}px`, width: `${all}px`, height: `${(h + top + up) * PX}px` });
  Object.assign(canvas.style, { left: `${x - side * PX}px`, bottom: `${up * PX}px` });
  canvas.style.setProperty("--up", `${up * PX}px`);
  // (it's as tall as that, and the page's own foot is some of it)
  link.style.minHeight = `${(h + up) * PX - foot}px`;
  // (a page that ends before the window does: it's all as far down as that)
  const short = frame.clientHeight - (column.offsetHeight - parseFloat(section.style.getPropertyValue("--down") || "0"));
  section.style.setProperty("--down", `${Math.max(0, short)}px`);
}

export function NextProject({ slug }: { slug: string }) {
  const reduced = usePrefersReducedMotion();
  useArrival();
  // (the last one goes round to the first)
  const next = PROJECTS[(PROJECTS.findIndex((one) => one.slug === slug) + 1) % PROJECTS.length];
  const change = useChange(hrefOf(next));
  const it = THINGS[next.slug];
  const { top = 0, side = 0 } = it;
  const section = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  /** what it looks like now: nothing if it's gone */
  const look = useRef<{ grid: Sheet | null; lit: boolean }>({ grid: null, lit: false });
  const own = useRef<ReturnType<typeof paper>>(null);
  const moving = useRef(0);
  const going = useRef(false);

  const show = (grid: Sheet | null, lit: boolean) => {
    look.current = { grid, lit };
    own.current?.again();
  };

  useEffect(() => {
    // (`lit`, or as it is till it's near a mouse)
    own.current = paper(canvas.current!, it.w + side * 2, it.h + top, (easel) => {
      const { grid, lit } = look.current;
      if (grid) easel.art(grid.rows(), side - grid.side, top - grid.top, lit ? {} : UNLIT);
    });
    look.current = { grid: it.rest(), lit: false };
    own.current.again();
    return () => {
      own.current?.stop();
      cancelAnimationFrame(moving.current);
    };
  }, [it, top, side]);

  /** plays a move of its own, once through, and then it's at rest again */
  const near = useRef(false);
  const plays = ({ ms, draw }: Thing["hover"], lit: boolean) => {
    let began = 0;
    const step = (now: number) => {
      began ||= now;
      const t = (now - began) / ms;
      moving.current = t < 1 ? requestAnimationFrame(step) : 0;
      show(t < 1 ? draw(t) : it.rest(), near.current || (lit && t < 1));
    };
    moving.current = requestAnimationFrame(step);
  };

  // it comes in once the page's end is there to be seen
  useEffect(() => {
    const el = section.current!;
    const place = () => el.isConnected && !going.current && placed(el, it);
    place();
    const ro = new ResizeObserver(place);
    ro.observe(el.closest(".fixed") ?? el);
    // (and as what's over it gets its size)
    const column = el.querySelector<HTMLElement>(".next-stage")!.offsetParent;
    if (column) ro.observe(column);
    // (nor is the name as wide till its font is there)
    document.fonts.addEventListener("loadingdone", place);
    const seen = new IntersectionObserver(
      ([{ isIntersecting }]) => {
        if (!isIntersecting) return;
        seen.disconnect();
        el.dataset.in = "";
        if (!it.comes || reduced || moving.current || going.current) return;
        show(it.comes.draw(0), near.current);
        plays(it.comes, false);
      },
      { threshold: 0.8 },
    );
    seen.observe(el.querySelector(".next-stage")!);
    return () => {
      ro.disconnect();
      document.fonts.removeEventListener("loadingdone", place);
      seen.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- (`plays` and `show` only touch refs)
  }, [it, reduced]);

  /** its own move: and it's lit for as long as the mouse is there */
  const hover = (on: boolean) => {
    near.current = on;
    if (going.current || moving.current) return;
    if (!on || reduced) show(it.rest(), on);
    else plays(it.hover, true);
  };

  const press = () => {
    if (going.current) return;
    going.current = true;
    cancelAnimationFrame(moving.current);
    moving.current = 0;
    // (it's there from now on, if it was only on its way in)
    section.current!.dataset.in = "now";
    let now = 0;
    const { on, open } = overWindow(canvas.current!, it);
    const trick = it.trick(on);
    /** what turns into something else, while the next page is waited for: it isn't in
     *  the picture of this one, or there'd be two of it */
    let waits: Sheet | null = null;
    const over = open((easel) => {
      trick.over?.(easel, now);
      if (waits) put(easel, waits, on.x, on.y);
    });
    const becomes = it.becomes && becoming(on, it.becomes, it.after);
    void turn({
      change,
      before: it.before,
      after: it.after,
      sounds: it.sounds,
      draw(at) {
        now = at;
        if (at <= it.before) show(trick.itself(at), true);
        over.again();
      },
      leaving() {
        if (!becomes) return;
        waits = look.current.grid;
        show(null, true);
        over.again();
      },
      arrived() {
        waits = null;
        if (becomes) over.again();
        becomes?.arrived();
        trick.arrived?.();
      },
      pages: trick.pages && (() => [...trick.pages!(), ...(becomes?.pages() ?? [])]),
      done() {
        over.remove();
        becomes?.done();
        going.current = false;
        show(it.rest(), false);
      },
    });
  };

  return (
    <section ref={section} className="next-project">
      <NextLink next={next} reduced={reduced} press={press} onPointerEnter={() => hover(true)} onPointerLeave={() => hover(false)}>
        <NextWords next={next} />
        <span className="next-stage">
          <canvas ref={canvas} data-press aria-hidden />
        </span>
      </NextLink>
    </section>
  );
}
