import { Fragment, type CSSProperties } from "react";

/** The next project's name, a letter at a time, so that the light
 *  can go along it. */

/** (the font hasn't got one: it's drawn on the same pixels) */
const ARROW = "M4 0h2v1h1v1h1v2h-1v1h-1v1h-2v-1h1v-1h-5v-2h5v-1h-1z";
const nth = (n: number) => ({ "--n": n }) as CSSProperties;

export function Lettering({ name }: { name: string }) {
  const words = name.split(" ");
  // (which of all its letters each word starts at)
  const starts = words.map((_, n) => words.slice(0, n).join("").length);
  return (
    <span className="next-name">
      {words.map((word, n) => (
        <Fragment key={n}>
          {n > 0 && " "}
          <span className="next-word">
            {word === "→" ? (
              <svg viewBox="0 0 8 6" shapeRendering="crispEdges" style={nth(starts[n])}>
                <path d={ARROW} />
              </svg>
            ) : (
              [...word].map((letter, k) => (
                <span key={k} style={nth(starts[n] + k)}>
                  {letter}
                </span>
              ))
            )}
          </span>
        </Fragment>
      ))}
    </span>
  );
}
