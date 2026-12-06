"use client";

import { useEffect, useMemo, useRef, type CSSProperties } from "react";
import { HERO_SQUARE } from "@/components/desk/ContributionName";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { rampColour } from "@/lib/goldRamp";
import {
  speakerAnalyser,
  speakerPlaying,
  speakerSampleRate,
  subscribeSpeaker,
  wantSpeakerLevels,
} from "@/lib/speakerAudio";
import { mulberry32 } from "@/lib/svg";
import { CLEAR, GUTTER_W, r2, useSize } from "./footerShared";

/**
 * The footer's fill as an equalizer: in each side gutter, columns of the
 * hero name's squares (`HERO_SQUARE`) stand on the bottom bar like an LED
 * level meter, bronze at the foot to pale at the top.
 *
 * At rest they're a still skyline, tallest at the screen's edge and short
 * beside the text. While the desk speaker plays (`lib/speakerAudio`), they
 * jump to the song: each column is a band of it, the bass at the screen's
 * edges and the treble beside the text, the two sides mirrored. They rise
 * at once and fall back a square at a time, each with one square left
 * hanging at its peak that drops after a moment, and when the song stops
 * they settle back into the skyline. Only while the footer's on screen.
 *
 * As the footer scrolls in, the columns grow up out of the bar (`--drift`,
 * `FooterDrift`), a whole square at a time. Under reduced motion they keep
 * to the skyline.
 *
 * Each column is drawn whole and clipped down to its height
 * (`clip-path`, from `--lit`), so a frame only writes one number a column.
 */

const { cell: CELL, pitch: PITCH, radius: RADIUS } = HERO_SQUARE;
/** room left over the tallest column, and under the columns, in px */
const TOP_CLEAR = 18;
const BOTTOM_CLEAR = 6;
/** the ramp's stretch the rows run up: a grey-bronze at the foot to the
 *  pale highlight at the top */
const SHADE_FOOT = 0.48;
const SHADE_TOP = 1;
/** the skyline at rest, as a share of the tallest column: beside the text… */
const REST_LOW = 0.12;
/** …rising to this at the screen's edge… */
const REST_HIGH = 0.78;
/** …this sharply, and each column off that by up to this many squares */
const REST_POW = 1.3;
const REST_JITTER = 1.4;
const SEEDS = { left: 4, right: 9 } as const;
/** the song's bands, from the bass at the screen's edge (Hz)… */
const F_LOW = 45;
/** …to the treble beside the text */
const F_HIGH = 9000;
/** the treble's lift, so the quieter high bands still move (a share,
 *  added toward the text) */
const TREBLE_LIFT = 0.35;
/** a band's level (0–1) to a share of the column: this curve… */
const CURVE = 1.7;
/** …and this gain */
const GAIN = 1.1;
/** how fast a column climbs to a louder level (share of the way a frame)… */
const ATTACK = 0.6;
/** …falls when it's quieter (squares a second)… */
const FALL = 22;
/** …and goes back to the skyline when the song stops (squares a second) */
const RETURN = 14;
/** a peak's square hangs this long (ms), then drops at this many squares a
 *  second */
const PEAK_HOLD = 380;
const PEAK_FALL = 9;

type Layout = {
  /** each column's left edge (from the pattern's left; the pattern's right
   *  edge is the text's), from the text out to the screen's edge */
  cols: number[];
  rows: number;
  height: number;
  rest: { left: number[]; right: number[] };
};

/** the columns that fit a `w` × `h` gutter, whole, and the skyline each side
 *  rests at */
function layColumns(w: number, h: number): Layout {
  const cols: number[] = [];
  for (let k = 0; ; k++) {
    const x0 = GUTTER_W - CLEAR - k * PITCH - CELL;
    if (x0 < GUTTER_W - w) break;
    cols.push(x0);
  }
  const rows = Math.max(1, Math.floor((h - TOP_CLEAR - BOTTOM_CLEAR + PITCH - CELL) / PITCH));
  const skyline = (seed: number) => {
    const rnd = mulberry32(seed);
    return cols.map((x0) => {
      const out = Math.min(1, Math.max(0, (GUTTER_W - x0 - CELL / 2) / w));
      const share = REST_LOW + (REST_HIGH - REST_LOW) * out ** REST_POW;
      const lit = Math.round(share * rows + (rnd() * 2 - 1) * REST_JITTER);
      return Math.min(rows, Math.max(1, lit));
    });
  };
  return {
    cols,
    rows,
    height: rows * PITCH - (PITCH - CELL),
    rest: { left: skyline(SEEDS.left), right: skyline(SEEDS.right) },
  };
}

/** a row's shade, foot to top */
const rowColour = (r: number, rows: number) =>
  rampColour(SHADE_FOOT + (SHADE_TOP - SHADE_FOOT) * (rows > 1 ? r / (rows - 1) : 1));

/** each column's level (in squares) from the analyser's spectrum: a band
 *  each, spaced evenly in pitch from the treble (beside the text) to the
 *  bass (at the screen's edge) */
function levelsFrom(bins: Uint8Array, n: number, rows: number, out: number[]) {
  const binHz = speakerSampleRate() / (bins.length * 2);
  const freq = (k: number) => F_HIGH * (F_LOW / F_HIGH) ** (n > 1 ? k / (n - 1) : 0);
  for (let k = 0; k < n; k++) {
    const a = freq(k + 0.5) / binHz;
    const b = freq(k - 0.5) / binHz;
    const i0 = Math.max(0, Math.floor(a));
    const i1 = Math.min(bins.length - 1, Math.max(i0, Math.ceil(b)));
    let sum = 0;
    for (let i = i0; i <= i1; i++) sum += bins[i];
    const level = sum / (i1 - i0 + 1) / 255;
    const lift = 1 + TREBLE_LIFT * (n > 1 ? 1 - k / (n - 1) : 0);
    out[k] = Math.min(rows, Math.max(0, (level * lift) ** CURVE * rows * GAIN));
  }
}

function Gutter({
  side,
  layout,
  gutterRef,
}: {
  side: "left" | "right";
  layout: Layout | null;
  gutterRef: React.Ref<HTMLDivElement>;
}) {
  return (
    <div
      ref={gutterRef}
      aria-hidden
      className={`pointer-events-none absolute inset-y-0 hidden w-[calc((100%_-_72rem)/2_+_1.5rem)] overflow-x-clip xl:block ${
        side === "left" ? "left-0" : "right-0 -scale-x-100"
      }`}
    >
      {layout && (
        <div className="absolute right-0" style={{ width: GUTTER_W, bottom: BOTTOM_CLEAR, height: layout.height }}>
          {layout.cols.map((x0, k) => (
            <div key={x0}>
              {/* the column, clipped down to its lit squares — and, while the
                  footer scrolls in, to that share of them still to grow */}
              <svg
                data-col
                width={r2(CELL)}
                height={r2(layout.height)}
                className="absolute bottom-0"
                style={
                  {
                    left: r2(x0),
                    "--lit": layout.rest[side][k],
                    clipPath: `inset(calc((${layout.rows} - round(var(--lit) * (1 - var(--drift, 0)), 1)) * ${r2(PITCH)}px) 0 0 0)`,
                  } as CSSProperties
                }
              >
                {Array.from({ length: layout.rows }, (_, r) => (
                  <rect
                    key={r}
                    y={r2(layout.height - CELL - r * PITCH)}
                    width={r2(CELL)}
                    height={r2(CELL)}
                    rx={r2(RADIUS)}
                    style={{ fill: rowColour(r, layout.rows) }}
                  />
                ))}
              </svg>
              {/* its peak, while the song plays */}
              <svg
                data-peak
                width={r2(CELL)}
                height={r2(CELL)}
                className="absolute bottom-0 opacity-0"
                style={{ left: r2(x0) }}
              >
                <rect width={r2(CELL)} height={r2(CELL)} rx={r2(RADIUS)} style={{ fill: rampColour(1) }} />
              </svg>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function FooterEqualizer() {
  const leftRef = useRef<HTMLDivElement>(null);
  const rightRef = useRef<HTMLDivElement>(null);
  const size = useSize(leftRef);
  const reduced = usePrefersReducedMotion();
  const layout = useMemo(() => (size ? layColumns(size.w, size.h) : null), [size]);

  // the next play press hooks the song up to the analyser
  useEffect(() => wantSpeakerLevels(), []);

  useEffect(() => {
    const left = leftRef.current;
    const right = rightRef.current;
    if (!layout || reduced || !left || !right) return;
    const n = layout.cols.length;
    const sides = [left, right].map((el, s) => ({
      cols: [...el.querySelectorAll<SVGElement>("[data-col]")],
      peaks: [...el.querySelectorAll<SVGElement>("[data-peak]")],
      rest: s === 0 ? layout.rest.left : layout.rest.right,
      level: (s === 0 ? layout.rest.left : layout.rest.right).slice(),
      shown: (s === 0 ? layout.rest.left : layout.rest.right).slice(),
      peak: new Array<number>(n).fill(0),
      held: new Array<number>(n).fill(0),
      peakShown: new Array<number>(n).fill(-1),
    }));
    let bins = new Uint8Array(0);
    const target = new Array<number>(n).fill(0);
    let onScreen = false;
    let raf = 0;
    let last = 0;

    const tick = (now: number) => {
      raf = 0;
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
      last = now;
      const analyser = speakerAnalyser();
      const live = speakerPlaying() && analyser !== null;
      if (live) {
        if (bins.length !== analyser.frequencyBinCount) bins = new Uint8Array(analyser.frequencyBinCount);
        analyser.getByteFrequencyData(bins);
        levelsFrom(bins, n, layout.rows, target);
      }
      let settling = false;
      for (const side of sides) {
        for (let k = 0; k < n; k++) {
          let level = side.level[k];
          if (live) {
            const t = target[k];
            level = t > level ? level + (t - level) * ATTACK : Math.max(t, level - FALL * dt);
          } else {
            const rest = side.rest[k];
            level = level < rest ? Math.min(rest, level + RETURN * dt) : Math.max(rest, level - RETURN * dt);
            if (level !== rest) settling = true;
          }
          side.level[k] = level;
          const lit = Math.round(level);
          if (lit !== side.shown[k]) {
            side.shown[k] = lit;
            side.cols[k].style.setProperty("--lit", String(lit));
          }
          // the peak: caught up by a louder level, held, then dropping
          if (live && level >= side.peak[k]) {
            side.peak[k] = level;
            side.held[k] = now;
          } else if (now - side.held[k] > PEAK_HOLD) {
            side.peak[k] = Math.max(0, side.peak[k] - PEAK_FALL * dt);
          }
          const top = Math.min(layout.rows, Math.round(side.peak[k]));
          const at = live && top > lit ? top - 1 : -1;
          if (at !== side.peakShown[k]) {
            side.peakShown[k] = at;
            const el = side.peaks[k];
            el.style.opacity = at < 0 ? "0" : "1";
            if (at >= 0) el.style.transform = `translateY(${-r2(at * PITCH)}px)`;
          }
        }
      }
      if (onScreen && (live || settling)) raf = requestAnimationFrame(tick);
      else last = 0;
    };
    const wake = () => {
      if (onScreen && !raf) raf = requestAnimationFrame(tick);
    };

    const io = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      wake();
    });
    io.observe(left);
    const unsubscribe = subscribeSpeaker(wake);
    return () => {
      io.disconnect();
      unsubscribe();
      cancelAnimationFrame(raf);
    };
  }, [layout, reduced]);

  return (
    <>
      <Gutter side="left" layout={layout} gutterRef={leftRef} />
      <Gutter side="right" layout={layout} gutterRef={rightRef} />
    </>
  );
}
