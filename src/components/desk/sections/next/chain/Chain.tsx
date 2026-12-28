"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { Pinned, goTo as pinTo, type Player } from "../../scroll/Pinned";
import { Links, type Join, type SceneId, type SceneKind, type ScenePlayer, type Setting, type Span } from "./links";
import "./chain.css";

const Link = createContext<{ links: Links; id: SceneId } | null>(null);

/** One of them. `begin`'s handed its element, which is a window tall and wide,
 *  and hands back what draws it. Nothing of it's seen till it's been got to */
export function Scene({ begin, label, className = "", children }: { begin: (el: HTMLElement, setting: Setting) => ScenePlayer; label: string; className?: string; children?: ReactNode }) {
  const { links, id } = useContext(Link)!;
  const reduced = usePrefersReducedMotion();
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const player = begin(el, { reduced, notebook: el.closest("[data-about]")?.querySelector<HTMLElement>(".planner") ?? null });
    const off = links.add(id, el, player);
    return () => {
      off();
      player.remove?.();
    };
  }, [links, id, begin, reduced]);
  return (
    <section ref={ref} data-scene={id} aria-label={label} className={`chain-scene ${className}`}>
      {children}
    </section>
  );
}

/** the way from one to the next: only a layer of its own, and what draws it */
function Joint({ links, id, from, to, join, kitchen, music }: { links: Links; id: string; from: SceneId; to: SceneId; join: Join; kitchen: string; music: string }) {
  const reduced = usePrefersReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const layer = ref.current;
    const [a, b] = [from, to].map((scene) => layer?.parentElement?.querySelector<HTMLElement>(`[data-scene=${scene}]`));
    if (reduced || !layer || !a || !b) return;
    const player = join.begin({ layer, from: a, to: b, kitchen, music });
    const off = links.join(id, layer, player);
    return () => {
      off();
      player.remove?.();
      layer.replaceChildren();
    };
  }, [links, id, from, to, join, kitchen, music, reduced]);
  return <div ref={ref} aria-hidden data-join={id} className="chain-join" />;
}

export type Linked = { scenes: readonly (readonly [SceneId, SceneKind])[]; joins: readonly Join[] };

/** each one's stretch, and between them the joins', in windows */
function spansOf({ scenes, joins }: Linked): Span[] {
  let at = 0;
  const take = (id: string, screens: number) => ({ id, from: at, to: (at += screens) });
  return scenes.flatMap(([id, { screens }], n) => [...(n ? [take(`${scenes[n - 1][0]}-${id}`, joins[n - 1].screens)] : []), take(id, screens)]);
}

/** how many windows of it are over the notebook: till the kitchen's gone */
export const holdOf = ({ scenes, joins }: Linked) => scenes[0][1].screens + (joins[0]?.screens ?? 0);

export function Chain({ linked, kitchen, music }: { linked: Linked; kitchen: string; music: string }) {
  const [links] = useState(() => new Links());
  const ref = useRef<HTMLDivElement>(null);
  const spans = JSON.stringify(spansOf(linked));
  const total = spansOf(linked).at(-1)!.to;

  const begin = useCallback(
    (_: HTMLElement, reduced: boolean): Player => {
      links.lay(JSON.parse(spans), reduced);
      return { size: (w, h) => links.size(w, h), play: (p) => links.play(p * links.total) };
    },
    [links, spans],
  );
  // (laid out otherwise, it stays where it was in what it was in)
  useEffect(() => {
    const at = links.wanted;
    if (at !== null && ref.current) pinTo(ref.current, at / links.total, true);
  }, [links, begin]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const go = (e: Event) => {
      const id = (e.target as HTMLElement).dataset.scene!;
      const span = links.span(id);
      const p = (e as CustomEvent<number>).detail;
      if (!span) return;
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) links.scene(id)?.player.play(p, 1, 0);
      else pinTo(el, (span.from + p * (span.to - span.from)) / links.total);
    };
    el.addEventListener("chain-go", go);
    return () => el.removeEventListener("chain-go", go);
  }, [links]);

  return (
    <Pinned screens={total} begin={begin} label="Away from the desk" className="chain">
      <div ref={ref} data-spans={spans} className="chain-scenes">
        {linked.scenes.map(([id, { View }]) => (
          <Link key={id} value={{ links, id }}>
            <View />
          </Link>
        ))}
        {linked.joins.slice(0, linked.scenes.length - 1).map((join, n) => {
          const [from, to] = [linked.scenes[n][0], linked.scenes[n + 1][0]];
          return <Joint key={`${from}-${to}`} id={`${from}-${to}`} {...{ links, from, to, join, kitchen, music }} />;
        })}
      </div>
    </Pinned>
  );
}
