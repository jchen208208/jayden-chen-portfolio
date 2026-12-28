"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { cutOf, type Cut } from "./cuts";
import { lid } from "./lid";
import { movingOn } from "./moving";
import type { Show, Stage, Sticker } from "./show";
import "./laptop.css";

/**
 * How the stickers get to their places as Skills opens: a laptop that's covered
 * in them comes up, and they're peeled off it one after another (`lid.ts`). It's
 * worked out for the window it's in and written down (`Show`), then played with
 * pictures of the board's own stickers. Those never move: each comes out of
 * hiding where it always is, once it's got there. A click cuts it short, and with
 * reduced motion there's only the board.
 */

/** before it starts, ms */
const PAUSE = 250;
/** the longest the board waits for the laptop's pictures, once the section's
 *  open, ms: on a connection as slow as that it does without */
const PATIENCE = 4000;

const groupsOf = (board: HTMLElement) => [...board.querySelectorAll<HTMLElement>("[role=group]")].filter((el) => el.querySelector(".sticker"));

/** the board's own stickers, names and all, as they are at rest */
function measure(board: HTMLElement): Omit<Stage, "cuts" | "els"> {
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

export function Laptop({ children }: { children: ReactNode }) {
  const reduced = usePrefersReducedMotion();
  const rootRef = useRef<HTMLDivElement>(null);
  const underRef = useRef<HTMLDivElement>(null);
  const overRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    const under = underRef.current;
    const over = overRef.current;
    const card = root?.closest<HTMLElement>("[data-cards-revealed]");
    const view = root?.closest<HTMLElement>("[role=dialog]");
    if (reduced || !root || !under || !over || !card || !view) return;

    const stickers = [...root.querySelectorAll<HTMLElement>(".sticker")];
    const names = groupsOf(root).map((group) => group.querySelector("h3")!);
    const moving = movingOn(over);
    let gone = false;
    let show: Show | null = null;
    let stage: Stage | null = null;
    // how far through it is, ms, and whether it's begun
    let at = 0;
    let begun = false;
    let raf = 0;
    let last = 0;
    root.dataset.laptop = "waiting";

    const draw = () => {
      if (!show || !stage) return;
      const done = at >= show.lasts;
      root.dataset.laptop = done ? "done" : "playing";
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
      at = Math.min(show.lasts, at + Math.min(50, last ? now - last : 16));
      last = now;
      draw();
      if (at < show.lasts) raf = requestAnimationFrame(tick);
      else last = 0;
    };

    let revealed = card.dataset.cardsRevealed === "true";
    let timer = 0;
    let late = 0;
    const begin = () => {
      if (!revealed || begun) return;
      if (!show) {
        late ||= window.setTimeout(giveUp, PATIENCE);
        return;
      }
      window.clearTimeout(late);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        begun = true;
        raf ||= requestAnimationFrame(tick);
      }, PAUSE);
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
      const ready = { ...next, els: stickers, cuts };
      const made = await lid(ready);
      if (stale()) return;
      const through = show ? at / show.lasts : 0;
      stage = ready;
      show = made;
      under.replaceChildren(made.thing.el);
      moving.fit(next.w, next.h, cuts);
      at = through * made.lasts;
      draw();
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
      settle = window.setTimeout(() => prepare().catch(giveUp), 60);
    });
    ro.observe(root);

    /** if anything it needs won't load, or not soon enough, it's just the board */
    function giveUp() {
      if (gone) return;
      stop();
      tidy();
    }
    const cutShort = () => {
      if (!show || !begun || at >= show.lasts) return;
      at = show.lasts;
      draw();
    };
    view.addEventListener("pointerdown", cutShort);

    const stop = () => {
      gone = true;
      for (const one of [timer, late, settle]) window.clearTimeout(one);
      cancelAnimationFrame(raf);
      mo.disconnect();
      ro.disconnect();
      view.removeEventListener("pointerdown", cutShort);
    };
    const tidy = () => {
      moving.canvas.remove();
      under.replaceChildren();
      for (const el of stickers) el.removeAttribute("data-away");
      for (const el of names) el.removeAttribute("data-up");
      delete root.dataset.laptop;
    };
    begin();
    return () => {
      stop();
      tidy();
    };
  }, [reduced]);

  return (
    <div ref={rootRef} className="laptop">
      <div ref={underRef} aria-hidden className="laptop-layer" />
      {children}
      <div ref={overRef} aria-hidden className="laptop-layer laptop-moving" />
    </div>
  );
}
