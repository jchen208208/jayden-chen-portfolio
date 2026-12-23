"use client";

import { useCallback, useEffect, useId, useRef, useState, type CSSProperties } from "react";
import { DESK_FILL } from "../pixel/palette";
import { INK as CRITTER_INK, toPaths } from "../sections/pixelArt";
import { CAP, NAME_GREYS } from "./art";
import { sceneFor, type SceneLetter, type ScenePiece, type Word } from "./scene";
import "./letters/fx.css";

/**
 * The hero name, and the "Hi!" under the desk, spelled in pixel-art objects
 * (`scene.ts`). As the page loads each letter drops in from up and to the
 * right and bounces twice into its place, squashing on each landing; as it
 * settles its light switches on, and the ghost in the pipes peeks up.
 *
 * Hovering a letter starts its hover effect (`SceneFx`), which then plays
 * out, `.nm-playing` on the letters playing it, while its CSS moves the letter
 * and switches pieces of art over its face — in one of a few places, picked at
 * random, if it has them.
 *
 * All of it but starting those is CSS (`.nm-*` in globals.css and
 * `letters/*.css`), so it plays from the first paint, before the page is
 * hydrated. Each letter is one SVG at `--npx` screen px per art pixel — 4, the
 * lotus's scale, unless the window's too narrow to fit the name at that.
 * Decorative: put the word itself alongside as text.
 */

/** the desk's inks, plus the name's lighter greys */
const INK: Record<string, string> = { ...DESK_FILL, ...NAME_GREYS };

/** art px of a word's headroom (the ghost, what the effects throw up) that
 *  tuck up into the gap over it — the "Under construction" pill's `mb-7`,
 *  28px — so it doesn't push the page down */
const TUCK = 7;

/** when each letter starts in, ms after the word mounts, and how long its
 *  entrance takes to settle */
const TIMING = { start: 120, stagger: 95, settle: 880 };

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
  playing,
  spot,
  onPlay,
}: {
  l: SceneLetter;
  index: number;
  /** its hover effect is playing */
  playing: boolean;
  /** the place its effect picked, the last time it played */
  spot: number;
  onPlay: (play: { group: string; ms: number; spots: number }) => void;
}) {
  const clipId = `nm${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const start = TIMING.start + index * TIMING.stagger;
  const { box, peeker, fx } = l;

  const slot = {
    "--i": index,
    "--start": `${start}ms`,
    "--at": `${start + TIMING.settle}ms`,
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
            <g transform={`translate(${l.artX} 0)`}>
              <Paths rows={l.art.rows} />
              <g className="nm-lit">
                <Paths rows={l.art.lit} />
              </g>
            </g>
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
    </span>
  );
}

export default function NameArt({ text }: { text: Word }) {
  const s = sceneFor(text);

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

  const root = {
    // 4px an art pixel, or smaller if the window can't fit the name at that
    "--npx": `min(4px, calc(92vw / ${s.width + 8}))`,
    width: px(s.width),
    height: px(s.head + CAP + s.foot),
    marginTop: px(-Math.min(s.head, TUCK)),
  } as CSSProperties;

  return (
    <span className="nm-name" style={root}>
      <span className="nm-row" style={{ top: px(s.head) }}>
        {s.letters.map((l, i) => (
          <Letter
            key={i}
            l={l}
            index={i}
            playing={!!l.fx && playing.has(l.fx.play.group)}
            spot={(l.fx && spots[l.fx.play.group]) ?? 0}
            onPlay={play}
          />
        ))}
      </span>
    </span>
  );
}
