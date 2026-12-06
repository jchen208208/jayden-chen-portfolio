import type { CSSProperties } from "react";
import { mulberry32 } from "@/lib/svg";
import { PX } from "./pixel";

/**
 * Specks of the light drifting about a résumé theme: fireflies that wander
 * and blink, or embers that rise off a fire and go out. Each is one art
 * pixel, moving in whole-pixel steps (`.rt-drift` in globals.css), so it
 * stays as crisp as the art round it — no blur, no fade.
 *
 * Placed by a seed, so the server and the browser agree. Gone under reduced
 * motion.
 */

type Kind = "firefly" | "ember";

/** a step a whole number of pixels, `n` of them each `steps` frames long */
const pxSteps = (rnd: () => number, most: number) => Math.round((rnd() * 2 - 1) * most) * PX;

export default function Drift({
  kind,
  count,
  seed,
  className = "",
}: {
  kind: Kind;
  count: number;
  seed: number;
  className?: string;
}) {
  const rnd = mulberry32(seed);
  const specks = Array.from({ length: count }, () => {
    const left = rnd() * 100;
    const top = rnd() * 100;
    const style =
      kind === "firefly"
        ? {
            left: `${left}%`,
            top: `${top}%`,
            "--x1": `${pxSteps(rnd, 6)}px`,
            "--y1": `${pxSteps(rnd, 5)}px`,
            "--x2": `${pxSteps(rnd, 8)}px`,
            "--y2": `${pxSteps(rnd, 6)}px`,
            "--x3": `${pxSteps(rnd, 6)}px`,
            "--y3": `${pxSteps(rnd, 5)}px`,
            "--dur": `${(9 + rnd() * 7).toFixed(2)}s`,
            "--blink": `${(2.6 + rnd() * 2.4).toFixed(2)}s`,
            "--delay": `${(-rnd() * 16).toFixed(2)}s`,
          }
        : {
            left: `${left}%`,
            bottom: 0,
            "--x1": `${pxSteps(rnd, 4)}px`,
            "--up": `${-Math.round(20 + rnd() * 30) * PX}px`,
            "--dur": `${(2.4 + rnd() * 2).toFixed(2)}s`,
            "--delay": `${(-rnd() * 4.4).toFixed(2)}s`,
          };
    return style as CSSProperties;
  });

  return (
    <div aria-hidden className={`rt-drift pointer-events-none ${className}`}>
      {specks.map((style, i) => (
        <span key={i} className={kind === "firefly" ? "rt-firefly" : "rt-ember"} style={style} />
      ))}
    </div>
  );
}
