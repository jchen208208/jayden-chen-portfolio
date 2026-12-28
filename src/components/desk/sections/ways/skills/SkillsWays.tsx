"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { Board, Row, remembered } from "../../scroll/Board";
import { addPixels, clamp } from "../../passage/stage";
import { jar } from "./jar";
import { lid } from "./lid";
import { sheet } from "./sheet";
import type { Show, SkillsWay, Stage, Sticker } from "./show";
import { sorter } from "./sorter";
import "./skills.css";

/**
 * Development only: ways for the stickers to get to their places as Skills
 * opens. Each is worked out for the window it's in and written down (`Show`),
 * then played over the board's own stickers, which are where they always are
 * once it's done. It plays by itself, a click cutting it short, or goes as far as
 * it's been scrolled.
 */

export const SKILLS_WAYS = { jar: "The jar", sorter: "The sorter", sheet: "The sticker sheet", lid: "The laptop lid", none: "As it is now" } as const;
const PLAYED = { itself: "Plays by itself", scroll: "Follows your scroll" } as const;
const lab = remembered("skills-lab-1", { way: SKILLS_WAYS, played: PLAYED });

const WAYS: Partial<Record<keyof typeof SKILLS_WAYS, SkillsWay>> = { jar, sorter, sheet, lid };

/** before it starts by itself, ms */
const PAUSE = 250;
/** scrolled through at this many px to a second of it */
const PER_SECOND = 620;
/** how fast it catches up with the scroll: this much of what's left, a ms */
const CATCH_UP = 0.009;

const groupsOf = (board: HTMLElement) => [...board.querySelectorAll<HTMLElement>("[role=group]")].filter((el) => el.querySelector(".sticker"));

/** the board's own stickers, names and all, as they are at rest */
function measure(board: HTMLElement): Stage {
  const [w, h] = [document.documentElement.clientWidth, document.documentElement.clientHeight];
  const stickers: Sticker[] = [];
  const names: Stage["names"][number][] = [];
  let scale = 1;
  groupsOf(board).forEach((group, g) => {
    const name = group.querySelector("h3")!.getBoundingClientRect();
    names.push({ x: name.x + name.width / 2, y: name.y + name.height / 2, w: name.width, h: name.height });
    for (const el of group.querySelectorAll<HTMLElement>(".sticker")) {
      const { x, y, width, height } = el.getBoundingClientRect();
      // (as `skills.tsx` sets them: how wide in its own units, and how far round)
      scale = width / parseFloat(el.style.width.replace("calc(", ""));
      const turn = parseFloat(el.querySelector<HTMLElement>(".sticker-tilt")!.style.rotate) || 0;
      stickers.push({ group: g, x: x + width / 2, y: y + height / 2, w: width, h: height, turn });
    }
  });
  // (the mat's as far in from the window as `DeskScene` puts it, and its ruled
  // part as far in from that as `skills.tsx` does)
  const inset = (w < 640 ? 12 : 24) + 44;
  return { w, h, mat: { left: inset, right: w - inset, top: inset, bottom: h - inset }, px: 3, scale, stickers, names };
}

export function SkillsWays({ children }: { children: ReactNode }) {
  const reduced = usePrefersReducedMotion();
  const { way, played } = lab.use();
  const [again, setAgain] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const underRef = useRef<HTMLDivElement>(null);
  const overRef = useRef<HTMLDivElement>(null);
  const cutRef = useRef<HTMLDivElement>(null);
  const run = reduced ? undefined : WAYS[way];

  useEffect(() => {
    const root = rootRef.current;
    const under = underRef.current;
    const over = overRef.current;
    const cut = cutRef.current;
    const card = root?.closest<HTMLElement>("[data-cards-revealed]");
    const view = root?.closest<HTMLElement>("[role=dialog]");
    if (!run || !root || !under || !over || !cut || !card || !view) return;

    const stickers = [...root.querySelectorAll<HTMLElement>(".sticker")];
    const names = groupsOf(root).map((group) => group.querySelector("h3")!);
    const layers = [addPixels(under, 1), addPixels(over, 1)];
    let gone = false;
    let show: Show | null = null;
    let stage: Stage | null = null;
    let rasters: ReturnType<(typeof layers)[0]["fit"]>[] = [];
    // how far through it is, ms, and how far it's to go
    let at = 0;
    let to = 0;
    let raf = 0;
    let last = 0;
    root.dataset.way = way;
    // the shapes they're cut out of
    const shapes: HTMLElement[] = [];
    const cutOut = () => {
      if (!show?.shapes || !stage || shapes.length) return;
      stickers.forEach((el, i) => {
        const { x, y, w, h, turn } = stage!.stickers[i];
        const shape = document.createElement("div");
        shape.className = "skills-shape";
        shape.style.cssText = `left:${x - w / 2}px;top:${y - h / 2}px;width:${w}px;height:${h}px;rotate:${turn}deg;--s:${getComputedStyle(el).getPropertyValue("--s")}`;
        shape.append(el.querySelector(".sticker-art")!.cloneNode(true));
        cut.append(shape);
        shapes.push(shape);
      });
    };

    const draw = () => {
      if (!show || !stage) return;
      const done = at >= show.lasts;
      root.toggleAttribute("data-playing", !done);
      const spots = done ? null : show.at(at);
      stickers.forEach((el, i) => {
        const [spot, home] = [spots?.[i], stage!.stickers[i]];
        el.style.transform = spot ? `translate(${(spot.x - home.x).toFixed(1)}px, ${(spot.y - home.y).toFixed(1)}px) rotate(${(spot.turn - home.turn).toFixed(2)}deg) scale(${spot.size.toFixed(3)})${spot.peel ? ` perspective(500px) rotate3d(1, -1, 0, ${spot.peel.toFixed(1)}deg)` : ""}` : "";
        el.style.zIndex = spot?.over ? String(spot.over) : "";
        el.style.opacity = spot?.seen === undefined ? "" : String(spot.seen);
      });
      const left = done ? null : show.shapes?.(at);
      cut.style.visibility = left ? "" : "hidden";
      left?.forEach((spot, i) => {
        const home = stage!.stickers[i];
        shapes[i].style.transform = `rotate(${(-home.turn).toFixed(2)}deg) translate(${(spot.x - home.x).toFixed(1)}px, ${(spot.y - home.y).toFixed(1)}px) rotate(${spot.turn.toFixed(2)}deg) scale(${spot.size.toFixed(3)})`;
      });
      names.forEach((el, g) => el.toggleAttribute("data-up", done || at >= show!.named[g]));
      [show.under, show.over].forEach((paint, i) => {
        rasters[i].pixels.fill(0);
        if (!done) paint?.(at, rasters[i]);
        layers[i].show();
      });
    };

    const tick = (now: number) => {
      raf = 0;
      if (!show) return;
      const gap = Math.min(50, last ? now - last : 16);
      last = now;
      if (played === "itself") at = Math.min(to, at + gap);
      else {
        at += (to - at) * (1 - Math.exp(-gap * CATCH_UP));
        if (Math.abs(to - at) < 1) at = to;
      }
      draw();
      if (at !== to) raf = requestAnimationFrame(tick);
      else last = 0;
    };
    const go = (next: number) => {
      to = show ? clamp(next, 0, show.lasts) : next;
      if (show && at !== to) raf ||= requestAnimationFrame(tick);
    };

    let revealed = card.dataset.cardsRevealed === "true";
    let timer = 0;
    const begin = () => {
      if (!show || !revealed || played !== "itself" || to > 0) return;
      timer = window.setTimeout(() => go(show!.lasts), PAUSE);
    };

    // (a window that's changed size has it worked out afresh)
    let asked = 0;
    const prepare = async () => {
      const mine = ++asked;
      for (const el of stickers) el.style.transform = "";
      const next = measure(root);
      if (!next.scale) return;
      const made = await run(next);
      if (gone || mine !== asked) return;
      const share = show ? at / show.lasts : 0;
      stage = next;
      show = made;
      rasters = layers.map((layer) => layer.fit({ w: next.w, h: next.h, px: next.px, runway: 0, reel: { top: 0, bottom: 0 }, photo: { x: 0, y: 0, w: 0, h: 0 } }));
      for (const shape of shapes.splice(0)) shape.remove();
      cutOut();
      at = share * made.lasts;
      to = share >= 1 ? made.lasts : to ? (played === "itself" ? made.lasts : at) : 0;
      draw();
      if (at !== to) raf ||= requestAnimationFrame(tick);
      begin();
    };

    // the window's laid out (and shown) by the time it's opened
    const mo = new MutationObserver(() => {
      revealed = card.dataset.cardsRevealed === "true";
      begin();
    });
    mo.observe(card, { attributes: true, attributeFilter: ["data-cards-revealed"] });
    let size = "";
    let settle = 0;
    const ro = new ResizeObserver(() => {
      const now = `${root.clientWidth} ${root.clientHeight} ${window.innerHeight}`;
      if (now === size || !root.clientHeight) return;
      size = now;
      window.clearTimeout(settle);
      settle = window.setTimeout(prepare, 60);
    });
    ro.observe(root);

    const onWheel = (e: WheelEvent) => {
      if (played === "scroll" && show) go(to + (e.deltaY * (e.deltaMode ? 30 : 1) * 1000) / PER_SECOND);
    };
    const onKey = (e: KeyboardEvent) => {
      const by = { ArrowDown: 0.12, PageDown: 0.5, " ": 0.5, End: 9, ArrowUp: -0.12, PageUp: -0.5, Home: -9 }[e.key];
      if (played === "scroll" && show && by) go(to + by * show.lasts);
    };
    let finger: number | null = null;
    const onTouch = (e: TouchEvent) => {
      const y = e.touches[0]?.clientY ?? null;
      if (played === "scroll" && show && finger !== null && y !== null) go(to + ((finger - y) * 1600) / PER_SECOND);
      finger = y;
    };
    const letGo = () => {
      finger = null;
    };
    const cutShort = () => {
      if (!show || played !== "itself" || !to || at >= show.lasts) return;
      at = to = show.lasts;
      draw();
    };
    view.addEventListener("wheel", onWheel, { passive: true });
    view.addEventListener("touchmove", onTouch, { passive: true });
    view.addEventListener("touchend", letGo);
    view.addEventListener("pointerdown", cutShort);
    window.addEventListener("keydown", onKey);

    return () => {
      gone = true;
      window.clearTimeout(timer);
      window.clearTimeout(settle);
      cancelAnimationFrame(raf);
      mo.disconnect();
      ro.disconnect();
      view.removeEventListener("wheel", onWheel);
      view.removeEventListener("touchmove", onTouch);
      view.removeEventListener("touchend", letGo);
      view.removeEventListener("pointerdown", cutShort);
      window.removeEventListener("keydown", onKey);
      for (const { canvas } of layers) canvas.remove();
      for (const shape of shapes) shape.remove();
      for (const el of stickers) el.style.transform = el.style.zIndex = el.style.opacity = "";
      for (const el of names) el.removeAttribute("data-up");
      delete root.dataset.way;
      root.removeAttribute("data-playing");
    };
  }, [run, way, played, again]);

  return (
    // (another way, and any that's been moved goes back)
    <div key={`${way} ${played} ${again}`} ref={rootRef} className="skills-ways">
      <div ref={underRef} aria-hidden className="skills-layer" />
      <div ref={cutRef} aria-hidden className="skills-layer" />
      {children}
      <div ref={overRef} aria-hidden className="skills-layer" />
      <Board again={run && (() => setAgain((n) => n + 1))}>
        <Row label="The stickers" options={lab.options.way} on={way} onPick={(id) => lab.pick({ way: id as keyof typeof SKILLS_WAYS })} />
        {run && <Row label="How it plays" options={lab.options.played} on={played} onPick={(id) => lab.pick({ played: id as keyof typeof PLAYED })} />}
      </Board>
    </div>
  );
}
