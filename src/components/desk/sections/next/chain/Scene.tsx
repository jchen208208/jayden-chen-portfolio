"use client";

import { createContext, useContext, useEffect, useRef, type ReactNode } from "react";
import type { Links, SceneId, ScenePlayer } from "./links";

/** which of them it is, and what it's played by: what `Chain` tells a `Scene` */
export const Link = createContext<{ links: Links; id: SceneId } | null>(null);

/** One of them. `begin`'s handed its element, which is a window tall and wide,
 *  and hands back what draws it. Nothing of it's seen till it's been got to */
export function Scene({ begin, label, className = "", children }: { begin: (el: HTMLElement) => ScenePlayer; label: string; className?: string; children?: ReactNode }) {
  const { links, id } = useContext(Link)!;
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const player = begin(el);
    const off = links.add(id, el, player);
    return () => {
      off();
      player.remove?.();
    };
  }, [links, id, begin]);
  return (
    <section ref={ref} data-scene={id} aria-label={label} className={`chain-scene ${className}`}>
      {children}
    </section>
  );
}
