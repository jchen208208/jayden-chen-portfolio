"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { Board, Row, remembered } from "../../scroll/Board";
import { caughtUp } from "../glide";
import { clamp } from "../../passage/stage";
import { cutOf, type Cut } from "./cuts";
import { lid } from "./lid";
import { movingOn } from "./moving";
import { sheet } from "./sheet";
import type { Look, Show, SkillsWay, Stage, Sticker } from "./show";
import "./skills.css";

/**
 * Development only: ways for the stickers to get to their places as Skills
 * opens. Each is worked out for the window it's in and written down (`Show`),
 * then played with pictures of the board's own stickers. Those never move: each
 * comes out of hiding where it always is, once it's got there. It plays by itself,
 * a click cutting it short, or what they come on arrives by itself and the rest
 * goes as far as it's been scrolled.
 */

export const SKILLS_WAYS = { lid: "The laptop lid", sheet: "The sticker sheet", none: "As it is now" } as const;
const LOOKS: Record<Look, string> = { pixels: "Pixel versions", logos: "Same logos, tucked in" };
const PLAYED = { itself: "Plays by itself", scroll: "Follows your scroll" } as const;
const lab = remembered("skills-lab-3", { way: SKILLS_WAYS, look: LOOKS, played: PLAYED });

const WAYS: Partial<Record<keyof typeof SKILLS_WAYS, SkillsWay>> = { lid, sheet };

/** before it starts, ms */
const PAUSE = 250;
/** scrolled through at this many px to a second of it */
const PER_SECOND = 620;

const groupsOf = (board: HTMLElement) => [...board.querySelectorAll<HTMLElement>("[role=group]")].filter((el) => el.querySelector(".sticker"));

/** the board's own stickers, names and all, as they are at rest */
function measure(board: HTMLElement): Omit<Stage, "cuts" | "els" | "look"> {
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
  return { w, h, scale, stickers, names };
}

/** a moment for everything else, between two bits of work */
const breath = () => new Promise((then) => setTimeout(then));

export function SkillsWays({ children }: { children: ReactNode }) {
  const reduced = usePrefersReducedMotion();
  const { way, look, played } = lab.use();
  const [again, setAgain] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const underRef = useRef<HTMLDivElement>(null);
  const overRef = useRef<HTMLDivElement>(null);
  const run = reduced ? undefined : WAYS[way];

  useEffect(() => {
    const root = rootRef.current;
    const under = underRef.current;
    const over = overRef.current;
    const card = root?.closest<HTMLElement>("[data-cards-revealed]");
    const view = root?.closest<HTMLElement>("[role=dialog]");
    if (!run || !root || !under || !over || !card || !view) return;

    const stickers = [...root.querySelectorAll<HTMLElement>(".sticker")];
    const names = groupsOf(root).map((group) => group.querySelector("h3")!);
    const moving = movingOn(over);
    let gone = false;
    let show: Show | null = null;
    let stage: Stage | null = null;
    // how far through it is, ms, and how far it's to go
    let at = 0;
    let to = 0;
    let raf = 0;
    let last = 0;
    root.dataset.way = way;

    const draw = () => {
      if (!show || !stage) return;
      const done = at >= show.lasts;
      root.toggleAttribute("data-playing", !done);
      const spots = show.at(at);
      stickers.forEach((el, i) => el.toggleAttribute("data-away", !!spots[i]));
      moving.draw(stage.cuts, spots, show.there);
      const { el, at: moved } = show.thing;
      const { x, y } = moved(at);
      el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      el.style.visibility = done ? "hidden" : "";
      names.forEach((name, g) => name.toggleAttribute("data-up", done || at >= show!.named[g]));
    };

    const tick = (now: number) => {
      raf = 0;
      if (!show) return;
      const gap = Math.min(50, last ? now - last : 16);
      last = now;
      if (played === "itself" || at < show.opens) at = Math.min(played === "itself" ? to : show.opens, at + gap);
      else {
        at += (to - at) * caughtUp(gap);
        if (Math.abs(to - at) < 1) at = to;
      }
      draw();
      if (at !== to) raf = requestAnimationFrame(tick);
      else last = 0;
    };
    const go = (next: number) => {
      if (!show) return;
      to = clamp(next, played === "itself" ? 0 : show.opens, show.lasts);
      if (at !== to) raf ||= requestAnimationFrame(tick);
    };

    let revealed = card.dataset.cardsRevealed === "true";
    let timer = 0;
    const begin = () => {
      if (!show || !revealed || to > 0) return;
      window.clearTimeout(timer);
      timer = window.setTimeout(() => go(played === "itself" ? show!.lasts : show!.opens), PAUSE);
    };

    // (a window that's changed size has it worked out afresh)
    let asked = 0;
    const prepare = async () => {
      const mine = ++asked;
      const stale = () => gone || mine !== asked;
      const next = measure(root);
      if (!next.scale) return;
      const cuts: Cut[] = [];
      for (const el of stickers) {
        cuts.push(await cutOf(el));
        await breath();
        if (stale()) return;
      }
      const ready = { ...next, els: stickers, cuts, look };
      const made = await run(ready);
      if (stale()) return;
      const share = show ? at / show.lasts : 0;
      const ended = show && to >= show.lasts;
      stage = ready;
      show = made;
      under.replaceChildren(made.thing.el);
      moving.fit(next.w, next.h, cuts);
      at = share * made.lasts;
      if (to) to = ended ? made.lasts : played === "itself" ? made.lasts : Math.max(at, made.opens);
      root.dataset.ready = "";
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
      // (and if anything it needs won't load, it's just the board)
      settle = window.setTimeout(() => prepare().catch(() => delete root.dataset.way), 60);
    });
    ro.observe(root);

    const scrolls = () => played === "scroll" && show && to > 0;
    const onWheel = (e: WheelEvent) => {
      if (scrolls()) go(to + (e.deltaY * (e.deltaMode ? 30 : 1) * 1000) / PER_SECOND);
    };
    const onKey = (e: KeyboardEvent) => {
      const by = { ArrowDown: 0.12, PageDown: 0.5, " ": 0.5, End: 9, ArrowUp: -0.12, PageUp: -0.5, Home: -9 }[e.key];
      if (scrolls() && by) go(to + by * show!.lasts);
    };
    let finger: number | null = null;
    const onTouch = (e: TouchEvent) => {
      const y = e.touches[0]?.clientY ?? null;
      if (scrolls() && finger !== null && y !== null) go(to + ((finger - y) * 1600) / PER_SECOND);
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
      moving.canvas.remove();
      under.replaceChildren();
      for (const el of stickers) el.removeAttribute("data-away");
      for (const el of names) el.removeAttribute("data-up");
      delete root.dataset.way;
      delete root.dataset.ready;
      root.removeAttribute("data-playing");
    };
  }, [run, way, look, played, again]);

  return (
    // (another way, and any that's been moved goes back)
    <div key={`${way} ${look} ${played} ${again}`} ref={rootRef} className="skills-ways">
      <div ref={underRef} aria-hidden className="skills-layer" />
      {children}
      <div ref={overRef} aria-hidden className="skills-layer skills-moving" />
      <Board again={run && (() => setAgain((n) => n + 1))}>
        <Row label="The stickers" options={lab.options.way} on={way} onPick={(id) => lab.pick({ way: id as keyof typeof SKILLS_WAYS })} />
        {way === "lid" && run && <Row label="The skill stickers on it" options={lab.options.look} on={look} onPick={(id) => lab.pick({ look: id as Look })} />}
        {run && <Row label="How it plays" options={lab.options.played} on={played} onPick={(id) => lab.pick({ played: id as keyof typeof PLAYED })} />}
      </Board>
    </div>
  );
}
