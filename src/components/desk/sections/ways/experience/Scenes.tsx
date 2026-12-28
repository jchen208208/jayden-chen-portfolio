"use client";

import { useParams } from "next/navigation";
import { useLayoutEffect, useRef, useState } from "react";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { EXPERIENCE } from "@/lib/site";
import { onRelight, readInks, share } from "../../passage/stage";
import { onScrolled, scrollerOf } from "../../scroll/scrolled";
import { change, dotsOf, light, plateOf, still, tall, type Change, type Dots, type Plate, type Tones } from "./dots";
import { readScenes, scenes } from "./pictures";
import "./experience.css";

/** the part of the way from one role to the next that the change takes: either
 *  side of it a finished scene's up */
const CHANGE = [0.3, 0.7] as const;
/** how wide what's in the middle is, px, and how much of the light's left under it */
const LIST = { wide: 672, under: 0.3 };
const PAGE = { wide: 800, under: 0.16 };

/** Development only: a scene per role behind Experience, in dots. Behind the
 *  list it's the scene of whichever role's in the middle of the window, and
 *  going from one role to the next its dots go and make the next one's. Behind a
 *  role's own page it's that role's, and stays put. */
export function Scenes() {
  const ref = useRef<HTMLCanvasElement>(null);
  const reduced = usePrefersReducedMotion();
  // (the page it was opened with: the desk's section stays there under a role's)
  const { slug } = useParams<{ slug?: string }>();
  const [page] = useState(() => EXPERIENCE.findIndex((role) => role.slug === slug));
  const [drawn, setDrawn] = useState(false);

  useLayoutEffect(() => {
    const canvas = ref.current;
    const scroller = canvas && scrollerOf(canvas);
    if (!canvas || !scroller) return;
    const show = showing(canvas, scroller, page, reduced);
    let gone = false;
    const begin = (all: Tones[]) => {
      if (gone) return;
      show.begin(all);
      setDrawn(true);
    };
    const all = scenes();
    if (all) begin(all);
    else readScenes().then(begin, () => {});
    const stop = page < 0 ? onScrolled(scroller, show.draw) : undefined;
    const unlight = onRelight(show.relight);
    let timer = 0;
    const ro = new ResizeObserver(() => {
      window.clearTimeout(timer);
      timer = window.setTimeout(show.fit, 150);
    });
    ro.observe(scroller);
    return () => {
      gone = true;
      show.end();
      stop?.();
      unlight();
      ro.disconnect();
      window.clearTimeout(timer);
    };
  }, [page, reduced]);

  return <canvas ref={ref} aria-hidden data-drawn={drawn || undefined} data-still={page >= 0 || undefined} className="xp-scenes" />;
}

/** how far down the roles the window is: 2 with the third in the middle, 2.5
 *  half way from it to the fourth */
function along(scroller: HTMLElement) {
  const { top } = scroller.getBoundingClientRect();
  const [h, at] = [scroller.clientHeight, scroller.scrollTop];
  // how far it's scrolled when each role's in the middle
  const stops = Array.from(scroller.querySelectorAll(".xp-item"), (item) => {
    const box = item.getBoundingClientRect();
    return at + box.top + box.height / 2 - top - h / 2;
  });
  const last = stops.length - 1;
  if (last < 1) return 0;
  // the first and the last may never get there (it's a tall window): they have
  // the two ends then, and those next to them make room
  const far = scroller.scrollHeight - h;
  const room = Math.min((stops[last] - stops[0]) * 0.7, far) / last;
  for (let i = 0; i <= last; i++) stops[i] = Math.max(stops[i], i ? stops[i - 1] + room : 0);
  for (let i = last; i >= 0; i--) stops[i] = Math.min(stops[i], i < last ? stops[i + 1] - room : far);
  const next = stops.findIndex((stop) => stop > at);
  if (next < 0) return last;
  return next && next - 1 + (at - stops[next - 1]) / (stops[next] - stops[next - 1]);
}

function showing(canvas: HTMLCanvasElement, scroller: HTMLElement, page: number, reduced: boolean) {
  const ctx = canvas.getContext("2d");
  let all: Tones[] = [];
  let plate: Plate | null = null;
  let image: ImageData | null = null;
  let dots: Dots[] = [];
  let changes: Change[] = [];
  let shown = -1;
  let idle = 0;

  const dotsFor = (i: number) => (dots[i] ??= dotsOf(all[i], plate!.w, plate!.h));
  const changeFrom = (i: number) => (changes[i] ??= change(dotsFor(i), dotsFor(i + 1), plate!.w, plate!.h));

  /** gets the changes ready while nothing's going on, one at a time */
  const prepare = () => {
    const next = Array.from({ length: all.length - 1 }, (_, i) => i).find((i) => !changes[i]);
    if (next === undefined) return;
    idle = window.setTimeout(() => {
      changeFrom(next);
      prepare();
    }, 60);
  };

  const draw = () => {
    if (!plate || !image) return;
    const at = page < 0 ? along(scroller) : page;
    const from = Math.min(all.length - 1, Math.floor(at));
    const part = share(at - from, ...CHANGE);
    const now = from + (reduced ? Math.round(part) : part);
    if (now === shown) return;
    shown = now;
    if (Number.isInteger(now)) still(plate, dotsFor(now));
    else changeFrom(from)(plate, part);
    ctx?.putImageData(image, 0, 0);
  };

  const relight = () => {
    if (!plate) return;
    const { x, v } = readInks();
    light(plate, x, v);
    shown = -1;
    draw();
  };

  const fit = () => {
    const [w, h] = [canvas.clientWidth, scroller.clientHeight];
    if (!w || !h || !all.length) return;
    const high = Math.min(h, Math.ceil(tall(all[0], w, h)));
    if (plate?.w === w && plate.h === high) return;
    window.clearTimeout(idle);
    canvas.width = w;
    canvas.height = high;
    canvas.style.height = `${high}px`;
    image = new ImageData(w, high);
    plate = plateOf(w, high, new Uint32Array(image.data.buffer), page < 0 ? LIST : PAGE);
    [dots, changes] = [[], []];
    relight();
    if (page < 0 && !reduced) prepare();
  };

  return {
    draw,
    relight,
    fit,
    begin(read: Tones[]) {
      all = read;
      fit();
    },
    end: () => window.clearTimeout(idle),
  };
}
