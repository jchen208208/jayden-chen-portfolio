"use client";

import { useCallback, useEffect, useId, useRef, useState, type CSSProperties } from "react";
import { DESK_FILL } from "../pixel/palette";
import { INK as CRITTER_INK, toPaths } from "../sections/pixelArt";
import { CAP, NAME_GREYS } from "./letters";
import { sceneFor, type Design, type Entrance, type Picks, type SceneLetter, type ScenePiece } from "./scene";

/**
 * The hero name drawn in one of the designs on trial (`scene.ts`), and its
 * entrance as the page loads:
 *
 * - sprout: a ground line draws out from the middle, then each letter pushes
 *   up out of it, stretching on the way up, squashing as it lands, kicking up
 *   a little dirt;
 * - hop: each letter drops in from up and to the right and bounces twice
 *   into its place, squashing on each landing.
 *
 * Then each letter's own finish plays as it settles: an object's light
 * switches on, vines climb and mushrooms pop up, a creature peeks up over
 * its letter. Hovering a letter gives it a little hop (and pops its
 * creature up, with its paws on the edge). An Objects 2 letter can have a
 * hover effect of its own (`SceneFx`), which a hover starts and which then
 * plays out, `.nm-playing` on the letters playing it, while its CSS moves
 * the letter and switches pieces of art over its face — in one of a few
 * places, picked at random, if it has them.
 *
 * All of it but starting those is CSS (`.nm-*` in globals.css), so it
 * plays from the first paint, before the page is hydrated. Each letter is
 * one SVG at `--npx` screen px per art pixel — 4, the lotus's and the
 * critters' scale, unless the window's too narrow to fit the name at that.
 */

/** the letters' and objects' letters, plus the name's lighter greys */
const INK: Record<string, string> = { ...DESK_FILL, ...NAME_GREYS };

/** art px of the name's headroom (mushrooms, creatures' ears) that tuck up
 *  into the gap over it — the "Under construction" pill's `mb-7`, 28px — so
 *  the title under the name starts where it did with the squares */
const TUCK = 7;

/** when each letter starts in, ms after the name mounts, and how long its
 *  entrance takes to settle */
const TIMING: Record<Entrance, { start: number; stagger: number; settle: number }> = {
  sprout: { start: 280, stagger: 70, settle: 620 },
  hop: { start: 120, stagger: 95, settle: 880 },
};

/** dirt kicked up as a letter breaks the ground: across its foot (share of
 *  its width), how far it flies sideways and up (art px), and its grey */
const DIRT = [
  { at: 0.15, dx: -4, up: 5, fill: "#7b7b81" },
  { at: 0.5, dx: 1, up: 7, fill: "#5a5a60" },
  { at: 0.85, dx: 5, up: 4, fill: "#7b7b81" },
] as const;

function Paths({ rows, ink = INK }: { rows: readonly string[]; ink?: Record<string, string> }) {
  return toPaths(rows, ink).map(({ letter, d }) => <path key={letter} d={d} fill={ink[letter]} />);
}

/** a CSS length of `n` art pixels */
const px = (n: number) => `calc(var(--npx) * ${n})`;

/** a hover effect's piece: two groups for its CSS to move (one each way, so
 *  a toss can arc; a clip, if it has one, between them, so the inner one
 *  moves under it), then its greys, its light, and its other light. `away`:
 *  it belongs to a place its effect hasn't picked this time, and is hidden */
function Piece({ p, away }: { p: ScenePiece; away: boolean }) {
  const clipId = `nm${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const inner = (
    <g className={`nm-${p.kind}-in`}>
      <g transform={`translate(${p.x} ${p.y})`}>
        <Paths rows={p.rows} />
        <g className="nm-lit">
          <Paths rows={p.lit} />
        </g>
        {p.alt && (
          <g className={`nm-${p.kind}-alt`}>
            <g className="nm-lit">
              <Paths rows={p.alt} />
            </g>
          </g>
        )}
      </g>
    </g>
  );
  return (
    <g className={away ? `nm-${p.kind} nm-away` : `nm-${p.kind}`} style={p.vars as CSSProperties}>
      {p.clip ? (
        <>
          <clipPath id={clipId}>
            <rect x={p.clip.x} y={p.clip.y} width={p.clip.w} height={p.clip.h} />
          </clipPath>
          <g clipPath={`url(#${clipId})`}>{inner}</g>
        </>
      ) : (
        inner
      )}
    </g>
  );
}

function Letter({
  l,
  index,
  entrance,
  playing,
  spot,
  onPlay,
}: {
  l: SceneLetter;
  index: number;
  entrance: Entrance;
  /** its hover effect is playing */
  playing: boolean;
  /** the place its effect picked, the last time it played */
  spot: number;
  onPlay: (play: { group: string; ms: number; spots: number }) => void;
}) {
  const clipId = `nm${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const t = TIMING[entrance];
  const start = t.start + index * t.stagger;
  const { box, peeker, fx } = l;

  const slot = {
    "--i": index,
    "--start": `${start}ms`,
    "--at": `${start + t.settle}ms`,
    ...fx?.vars,
    left: px(l.x),
    width: px(l.w),
    height: px(CAP),
  } as CSSProperties;
  const cls = ["nm-slot", fx && `nm-fx-${fx.name}`, playing && "nm-playing"].filter(Boolean).join(" ");

  const head = peeker && {
    "--rest": peeker.peek.rest,
    "--up": peeker.peek.up,
    "--rise": peeker.peek.up - peeker.peek.rest,
    "--sx": peeker.peek.side === "side" ? 1 : 0,
    "--sy": peeker.peek.side === "side" ? 0 : -1,
  };

  return (
    <span
      className={cls}
      style={slot}
      onPointerEnter={fx ? () => onPlay(fx.play) : undefined}
    >
      <span className="nm-letter">
        <span className="nm-bob">
          <svg
            aria-hidden
            viewBox={`${box.x} ${box.y} ${box.w} ${box.h}`}
            shapeRendering="crispEdges"
            overflow="visible"
            style={{ left: px(box.x), top: px(box.y), width: px(box.w), height: px(box.h) }}
          >
            {peeker && head && (
              <>
                <clipPath id={clipId}>
                  {peeker.area.map((r) => (
                    <rect key={`${r.x},${r.y}`} x={r.x} y={r.y} width={r.w} height={r.h} />
                  ))}
                </clipPath>
                <g clipPath={`url(#${clipId})`}>
                  <g className="nm-head" style={head as CSSProperties}>
                    <g transform={`translate(${peeker.hidden.x} ${peeker.hidden.y})`}>
                      <Paths rows={peeker.peek.critter.head} ink={CRITTER_INK} />
                      <g className="px-blink">
                        <Paths rows={peeker.blink} ink={CRITTER_INK} />
                      </g>
                    </g>
                  </g>
                </g>
              </>
            )}
            {fx?.under.map((p, n) => (
              <Piece key={n} p={p} away={p.spot !== undefined && p.spot !== spot} />
            ))}
            {l.layers.map((layer, n) => (
              <g key={n} className={`nm-${layer.kind}`} style={{ "--o": layer.order } as CSSProperties}>
                <g transform={`translate(${layer.x} ${layer.y})`}>
                  <Paths rows={layer.rows} />
                </g>
              </g>
            ))}
            {fx?.over.map((p, n) => (
              <Piece key={n} p={p} away={p.spot !== undefined && p.spot !== spot} />
            ))}
            {peeker && (
              <g className="nm-paws">
                {peeker.paws.map((p) => (
                  <g key={p.x} transform={`translate(${p.x} ${p.y})`}>
                    <Paths rows={p.rows} ink={CRITTER_INK} />
                  </g>
                ))}
              </g>
            )}
          </svg>
        </span>
      </span>
      {entrance === "sprout" &&
        DIRT.map((d) => (
          <span
            key={d.at}
            aria-hidden
            className="nm-dirt"
            style={
              {
                left: `calc(${d.at * 100}% - var(--npx) / 2)`,
                background: d.fill,
                "--dx": d.dx,
                "--up": d.up,
              } as CSSProperties
            }
          />
        ))}
    </span>
  );
}

export default function NameArt({
  design,
  entrance,
  text,
  picks,
}: {
  design: Design;
  entrance: Entrance;
  text: string;
  /** Objects 2's candidate for each letter */
  picks?: Picks;
}) {
  const s = sceneFor(design, text, picks);
  const t = TIMING[entrance];

  // the hover effects playing: each plays out once it's started, and a hover
  // while it plays doesn't start it again. One that plays in one of a few
  // places picks one at random as it starts, never the last one again.
  const [playing, setPlaying] = useState<ReadonlySet<string>>(() => new Set());
  const [spots, setSpots] = useState<Readonly<Record<string, number>>>({});
  const lastSpot = useRef(new Map<string, number>());
  const timers = useRef(new Map<string, number>());
  useEffect(() => {
    const live = timers.current;
    return () => live.forEach((id) => clearTimeout(id));
  }, []);
  const play = useCallback(({ group, ms, spots: n }: { group: string; ms: number; spots: number }) => {
    if (timers.current.has(group)) return;
    if (n > 1) {
      const last = lastSpot.current.get(group);
      const spot =
        last === undefined ? Math.floor(Math.random() * n) : (last + 1 + Math.floor(Math.random() * (n - 1))) % n;
      lastSpot.current.set(group, spot);
      setSpots((now) => ({ ...now, [group]: spot }));
    }
    setPlaying((now) => new Set(now).add(group));
    const id = window.setTimeout(() => {
      timers.current.delete(group);
      setPlaying((now) => {
        const next = new Set(now);
        next.delete(group);
        return next;
      });
    }, ms);
    timers.current.set(group, id);
  }, []);
  const last = t.start + (s.letters.length - 1) * t.stagger + t.settle;
  const g = s.ground;
  const gw = g.rows[0].length;

  const root = {
    // 4px an art pixel, or smaller if the window can't fit the name at that
    "--npx": `min(4px, calc(92vw / ${s.width + 8}))`,
    "--end": `${last}ms`,
    width: px(s.width),
    height: px(s.head + CAP + s.foot),
    marginTop: px(-Math.min(s.head, TUCK)),
  } as CSSProperties;

  return (
    <span className={`nm-name nm-${entrance} nm-${design}`} style={root}>
      <span className="nm-row" style={{ top: px(s.head) }}>
        {(entrance === "sprout" || g.grass) && (
          <svg
            aria-hidden
            className={g.grass ? "nm-ground nm-grass" : "nm-ground"}
            viewBox={`0 0 ${gw} ${g.rows.length}`}
            shapeRendering="crispEdges"
            style={{ left: px(g.x), top: px(g.y), width: px(gw), height: px(g.rows.length) }}
          >
            <Paths rows={g.rows} />
          </svg>
        )}
        {s.letters.map((l, i) => (
          <Letter
            key={i}
            l={l}
            index={i}
            entrance={entrance}
            playing={!!l.fx && playing.has(l.fx.play.group)}
            spot={(l.fx && spots[l.fx.play.group]) ?? 0}
            onPlay={play}
          />
        ))}
      </span>
    </span>
  );
}
