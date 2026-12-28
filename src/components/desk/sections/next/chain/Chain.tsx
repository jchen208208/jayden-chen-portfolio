"use client";

import { useCallback, useContext, useEffect, useRef, useState, type ComponentType } from "react";
import "../next.css"; // (first, for what each of them has of its own to go over it)
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { Pinned, goTo as pinTo, type Player } from "../../scroll/Pinned";
import { Kitchen } from "../kitchen/Kitchen";
import { Cassette } from "../music/Cassette";
import { Songs } from "../music/songs";
import { intoMusic } from "../music/becomes";
import { HandMap } from "../places/HandMap";
import { intoPlaces } from "../places/becomes";
import { Links, spansOf, type Join, type JoinId, type SceneId } from "./links";
import { Link } from "./Scene";
import "./chain.css";

/**
 * What comes after the awards, which isn't work: the kitchen, on the notebook's
 * next page, places I've been and music, each becoming the next as the page
 * scrolls on (`links.ts`).
 */

const SCENES: Record<SceneId, ComponentType> = { kitchen: Kitchen, places: HandMap, music: Cassette };
const JOINS: Record<JoinId, readonly [from: SceneId, to: SceneId, join: Join]> = {
  "kitchen-places": ["kitchen", "places", intoPlaces],
  "places-music": ["places", "music", intoMusic],
};

/** the way from one to the next: only a layer of its own, and what draws it */
function Joint({ links, id }: { links: Links; id: JoinId }) {
  const reduced = usePrefersReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const layer = ref.current;
    const [from, to, join] = JOINS[id];
    const [a, b] = [from, to].map((scene) => layer?.parentElement?.querySelector<HTMLElement>(`[data-scene=${scene}]`));
    if (reduced || !layer || !a || !b) return;
    const player = join({ layer, from: a, to: b });
    const off = links.join(id, layer, player);
    return () => {
      off();
      player.remove?.();
      layer.replaceChildren();
    };
  }, [links, id, reduced]);
  return <div ref={ref} aria-hidden data-join={id} className="chain-join" />;
}

export function Chain() {
  // (with no songs to be had there's no music)
  const songs = useContext(Songs).length > 0;
  const [links] = useState(() => new Links(spansOf(["kitchen", "kitchen-places", "places", ...(songs ? (["places-music", "music"] as const) : [])])));
  const reduced = usePrefersReducedMotion();
  const ref = useRef<HTMLDivElement>(null);

  const begin = useCallback(
    (_: HTMLElement, still: boolean): Player => {
      links.keepStill(still);
      return { size: (w, h) => links.size(w, h), play: (p) => links.play(p * links.total) };
    },
    [links],
  );

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const go = (e: Event) => {
      const id = (e.target as HTMLElement).dataset.scene!;
      const span = links.span(id);
      const p = (e as CustomEvent<number>).detail;
      if (!span) return;
      if (reduced) links.scene(id)?.player.play(p, 1, 0);
      else pinTo(el, (span.from + p * (span.to - span.from)) / links.total);
    };
    el.addEventListener("chain-go", go);
    return () => el.removeEventListener("chain-go", go);
  }, [links, reduced]);

  const ids = (Object.keys(SCENES) as SceneId[]).filter((id) => links.span(id));
  return (
    <Pinned screens={links.total} begin={begin} label="Away from the desk" className="chain">
      <div ref={ref} className="chain-scenes">
        {ids.map((id) => {
          const View = SCENES[id];
          return (
            <Link key={id} value={{ links, id }}>
              <View />
            </Link>
          );
        })}
        {(Object.keys(JOINS) as JoinId[]).filter((id) => links.span(id)).map((id) => (
          <Joint key={id} links={links} id={id} />
        ))}
      </div>
    </Pinned>
  );
}
