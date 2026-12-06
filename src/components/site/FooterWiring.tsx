"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { rampColour } from "@/lib/goldRamp";
import { speakerPlaying, subscribeSpeaker } from "@/lib/speakerAudio";
import { r2 } from "./footerShared";

/**
 * The footer's fill as the room's wiring: each thing on the desk has its
 * cable run down into the footer, and they all plug into one power strip in
 * the bottom bar, between the © and the theme swatches.
 *
 * Four come down each side gutter, in the order their devices stand on the
 * desk (`lib/desk`): the printer, the PC, the Projects screen and the Skills
 * laptop down the left; the Experience laptop, the lamp, the About monitor
 * and the speaker down the right. Each drops in from the dark above, spread
 * out, steps in at 45° to a neat bundle beside the text, turns in at 45°
 * along a lane under the text, and drops at 45° into its socket. They're
 * nested so none ever cross: the outermost device takes the lowest lane and
 * the outermost socket.
 *
 * They're the room's greys; the only light is the strip's switch. Hovering
 * a footer link lights its device's cable in the light, with a spark running
 * down it to the strip (`.wiring` in globals.css): each Explore link its
 * screen, GitHub the PC, the Résumé the printer. The speaker's lights while
 * the desk speaker plays.
 *
 * As the footer scrolls in, the cables run down and plug in as the page
 * bottoms out (`--drift`, `FooterDrift`).
 */

/** the cables down one side, from the text out to the screen's edge, and the
 *  footer link (`data-cable-link`) that lights each, if any */
const CABLES = {
  left: ["skills", "projects", "pc", "printer"],
  right: ["experience", "lamp", "about", "speaker"],
} as const;
const PER_SIDE = 4;

/** the bundle beside the text: its nearest cable's distance from the text,
 *  and the step from one cable to the next, in px */
const BUNDLE_IN = 12;
const LANE = 8;
/** where the cables come in, spread across the gutter: at most this far
 *  apart… */
const SPREAD_MAX = 40;
/** …and no nearer the screen's edge than this */
const EDGE_CLEAR = 16;
/** how far down (px) they all step in toward the bundle, together */
const STEP_Y = 34;
/** the shortest straight run between two bends */
const MIN_RUN = 10;
/** the lowest lane under the text, up from the content's bottom (px) */
const LANE_FLOOR = 10;
/** the inner cable's corner where it turns along its lane (px); each cable
 *  out from it widens its corner so the bundle keeps its spacing round it */
const TURN = 12;
/** the corner where a cable drops off its lane to its socket */
const DROP = 8;
/** the cables fade in over this much of the footer's top (px), so they seem
 *  to hang from the dark above */
const FADE_TOP = 40;
/** the strip: a socket's width, its height, the room at its ends, and the
 *  switch at its right end */
const SOCKET = 22;
const STRIP_H = 14;
const STRIP_PAD = 8;
const SWITCH_W = 18;
/** a plug: its width and height, and how far it sits down into the strip */
const PLUG_W = 12;
const PLUG_H = 12;
const PLUG_IN = 4;
/** the spark that runs down a lit cable: its length (px) and lap time (s) */
const SPARK = 22;
const SPARK_S = 1.3;
/** the cables' line width */
const LINE = 2;

type Cable = { id: string; d: string; length: number; plugX: number; plugY: number; grey: string };

/** the wiring for a `w`-wide footer whose content is `h` tall and whose
 *  bottom bar is `bar` tall — the left side worked out, the right its
 *  mirror image */
function layWiring(w: number, h: number, bar: number) {
  const textEdge = (w - 1152) / 2 + 24;
  const stripY = h + bar / 2 - STRIP_H / 2;
  const plugY = stripY + PLUG_IN - PLUG_H;
  const lowest = h - LANE_FLOOR;
  const turn = (i: number) => TURN + (2 - Math.SQRT2) * i * LANE;
  // how far apart they come in: as far as the gutter, and the drop before
  // the outermost one's turn, allow
  const bundleOut = textEdge - BUNDLE_IN - (PER_SIDE - 1) * LANE;
  const roomX = (bundleOut - EDGE_CLEAR) / (PER_SIDE - 1);
  const roomY = (lowest - turn(PER_SIDE - 1) - MIN_RUN - STEP_Y) / (PER_SIDE - 1);
  const spread = Math.max(LANE, Math.min(SPREAD_MAX, LANE + roomX, LANE + roomY));

  const cables: Cable[] = [];
  for (const side of ["left", "right"] as const) {
    const mx = (x: number) => r2(side === "left" ? x : w - x);
    for (let i = 0; i < PER_SIDE; i++) {
      const bx = textEdge - BUNDLE_IN - i * LANE;
      const ex = bx - i * (spread - LANE);
      const stepEnd = STEP_Y + (bx - ex);
      const y = lowest - (PER_SIDE - 1 - i) * LANE;
      const c = turn(i);
      // its socket: the outermost cable the outermost socket on its side
      const sx = w / 2 - (i + 0.5) * SOCKET;
      const pts: [number, number][] = [
        [ex, 0],
        [ex, STEP_Y],
        [bx, stepEnd],
        [bx, y - c],
        [bx + c, y],
        [sx - DROP, y],
        [sx, y + DROP],
        [sx, plugY],
      ];
      let length = 0;
      for (let p = 1; p < pts.length; p++) {
        length += Math.hypot(pts[p][0] - pts[p - 1][0], pts[p][1] - pts[p - 1][1]);
      }
      cables.push({
        id: CABLES[side][i],
        d: pts.map(([x, py], p) => `${p ? "L" : "M"}${mx(x)} ${r2(py)}`).join(""),
        length: Math.ceil(length),
        plugX: mx(sx),
        plugY: r2(plugY),
        // the greys, a touch lighter for each cable out, so the bundle reads
        // as separate lines
        grey: rampColour(0.1 + 0.07 * i),
      });
    }
  }
  const strip = {
    x: r2(w / 2 - PER_SIDE * SOCKET - STRIP_PAD),
    y: r2(stripY),
    w: r2(PER_SIDE * 2 * SOCKET + STRIP_PAD * 2 + SWITCH_W),
  };
  return { cables, strip, height: h + bar };
}

export default function FooterWiring() {
  const ref = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<{ w: number; h: number; bar: number } | null>(null);
  const [speakerOn, setSpeakerOn] = useState(false);

  // the content's size, and the bottom bar's height under it
  useEffect(() => {
    const el = ref.current;
    const footer = el?.closest("footer");
    if (!el || !footer) return;
    const measure = () => {
      const r = el.getBoundingClientRect();
      const f = footer.getBoundingClientRect();
      const next = { w: Math.round(r.width), h: Math.round(r.height), bar: Math.round(f.bottom - r.bottom) };
      setBox((b) => (b && b.w === next.w && b.h === next.h && b.bar === next.bar ? b : next));
    };
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    ro.observe(footer);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const update = () => setSpeakerOn(speakerPlaying());
    update();
    return subscribeSpeaker(update);
  }, []);

  const wiring = useMemo(() => (box ? layWiring(box.w, box.h, box.bar) : null), [box]);

  return (
    <div ref={ref} aria-hidden className="pointer-events-none absolute inset-0 hidden xl:block">
      {wiring && box && (
        <svg
          width={box.w}
          height={wiring.height}
          overflow="visible"
          className="wiring absolute top-0 left-0"
          data-speaker-on={speakerOn || undefined}
        >
          <defs>
            <linearGradient id="footer-wiring-fade" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2={FADE_TOP}>
              <stop offset="0" stopColor="#000" />
              <stop offset="1" stopColor="#fff" />
            </linearGradient>
            <mask id="footer-wiring-mask" maskUnits="userSpaceOnUse" x="0" y="0" width={box.w} height={wiring.height}>
              <rect width={box.w} height={wiring.height} fill="url(#footer-wiring-fade)" />
            </mask>
          </defs>

          <g mask="url(#footer-wiring-mask)">
            {wiring.cables.map((c) => (
              <g key={c.id} data-cable={c.id} style={{ "--cable-idle": c.grey } as CSSProperties}>
                {/* the cable, run down as the footer comes in */}
                <path
                  className="cable"
                  d={c.d}
                  fill="none"
                  strokeWidth={LINE}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  style={{
                    strokeDasharray: `${c.length} ${c.length}`,
                    strokeDashoffset: `calc(var(--drift, 0) * ${c.length}px)`,
                  }}
                />
                {/* the spark that runs down it while it's lit */}
                <path
                  className="cable-spark"
                  d={c.d}
                  fill="none"
                  strokeWidth={LINE + 0.5}
                  strokeLinecap="round"
                  style={
                    {
                      strokeDasharray: `${SPARK} ${c.length + SPARK}`,
                      "--spark-from": `${SPARK}px`,
                      "--spark-to": `${-c.length}px`,
                      "--spark-s": `${SPARK_S}s`,
                    } as CSSProperties
                  }
                />
              </g>
            ))}
          </g>

          {/* the strip, its plugs, and its switch's light */}
          <rect
            x={wiring.strip.x}
            y={wiring.strip.y}
            width={wiring.strip.w}
            height={STRIP_H}
            rx={4}
            strokeWidth={1.5}
            style={{ fill: "var(--card)", stroke: rampColour(0.3) }}
          />
          <rect
            x={r2(wiring.strip.x + wiring.strip.w - STRIP_PAD - SWITCH_W + 4)}
            y={r2(wiring.strip.y + 3)}
            width={SWITCH_W - 6}
            height={STRIP_H - 6}
            rx={2}
            strokeWidth={1}
            style={{ fill: "#000", stroke: rampColour(0.3) }}
          />
          <circle
            cx={r2(wiring.strip.x + wiring.strip.w - STRIP_PAD - SWITCH_W / 2 + 1)}
            cy={r2(wiring.strip.y + STRIP_H / 2)}
            r={1.75}
            style={{ fill: "var(--glow)" }}
          />
          {wiring.cables.map((c) => (
            <g key={c.id} data-cable={c.id} style={{ "--cable-idle": c.grey } as CSSProperties}>
              <rect
                className="cable-plug"
                x={r2(c.plugX - PLUG_W / 2)}
                y={c.plugY}
                width={PLUG_W}
                height={PLUG_H}
                rx={2}
                strokeWidth={1.5}
              />
            </g>
          ))}
        </svg>
      )}
    </div>
  );
}
