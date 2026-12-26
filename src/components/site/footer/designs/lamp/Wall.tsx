"use client";

import type { CSSProperties, Ref } from "react";
import Figure, { type FigureHandle } from "../../cast/Figure";
import type { Name } from "../../cast/sprites";
import { PX } from "./lampArt";
import { Contact, Elsewhere, Explore, Who, type WordsProps } from "./words";

/** what the lamp can be over, left to right, and how far along each (px) its
 *  figure stands: in where its words are short, and clear of them */
export const GROUPS = [
  { id: "explore", Words: Explore, at: 80 },
  { id: "elsewhere", Words: Elsewhere, at: 100 },
  { id: "contact", Words: Contact, at: 107 },
] as const;

const at = (px: number) => ({ "--at": `${px}px` }) as CSSProperties;

/*
 * Everything's here twice, one on top of the other: in greys, and a `twin` in
 * the light, which is cut to the shape of the lamp's (`lampStage`). So
 * whatever that crosses is lit just as far as it's crossed. Both lots of
 * figures are under both lots of words, so their moves go behind those.
 */

export function Figures({
  twin,
  who,
  figure,
  stand,
  ref,
}: {
  twin: boolean;
  who: readonly Name[];
  figure: (i: number, f: FigureHandle | null) => void;
  stand?: (i: number, el: HTMLDivElement | null) => void;
  ref?: Ref<HTMLDivElement>;
}) {
  return (
    <div ref={ref} aria-hidden className="ll-wall ll-figures" data-twin={twin || undefined}>
      <div />
      {GROUPS.map((g, i) => (
        <div key={g.id} className="ll-group">
          <div ref={(el) => stand?.(i, el)} className="ll-stand" style={at(g.at)}>
            <Figure ref={(f) => figure(i, f)} who={who[i]} px={PX} lit={twin} touch={false} />
          </div>
        </div>
      ))}
    </div>
  );
}

/** the words. Only the grey ones are there for reading and pressing */
export default function Wall({
  twin,
  said,
  onCopy,
  onPoint,
  onTouch,
  group,
  post,
  ref,
}: WordsProps & {
  /** a group's been pointed at (`soon`), or pressed or tabbed to — or no
   *  longer is */
  onPoint?: (group: number | null, soon?: boolean) => void;
  /** the mouse has come onto whoever's there */
  onTouch?: (group: number) => void;
  group?: (i: number, el: HTMLDivElement | null) => void;
  post?: Ref<HTMLDivElement>;
  ref?: Ref<HTMLDivElement>;
}) {
  return (
    <div ref={ref} className="ll-wall" data-twin={twin || undefined} aria-hidden={twin || undefined} inert={twin}>
      <div>{!twin && <Who />}</div>
      {GROUPS.map(({ id, Words, at: along }, i) => (
        <div
          key={id}
          ref={(el) => group?.(i, el)}
          className="ll-group"
          onPointerEnter={(e) => e.pointerType === "mouse" && onPoint?.(i, true)}
          onPointerLeave={(e) => e.pointerType === "mouse" && onPoint?.(null)}
          onFocus={(e) => e.target.matches(":focus-visible") && onPoint?.(i)}
          onClick={() => onPoint?.(i)}
        >
          {!twin && <div className="ll-stand ll-touch" style={at(along)} onPointerEnter={(e) => e.pointerType === "mouse" && onTouch?.(i)} />}
          <Words twin={twin} said={said} onCopy={onCopy} />
        </div>
      ))}
      <div ref={post} className="ll-post" />
    </div>
  );
}
