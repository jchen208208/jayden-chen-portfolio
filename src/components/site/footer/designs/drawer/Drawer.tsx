"use client";

import Link from "next/link";
import { useRef, useState, useSyncExternalStore, type CSSProperties, type FocusEvent, type ReactNode } from "react";
import { toPaths } from "@/components/desk/sections/pixelArt";
import { PROFILE, SECTION_ORDER, SECTIONS } from "@/lib/site";
import { Icon } from "../../../icons";
import Figure, { type FigureHandle } from "../../cast/Figure";
import { NAMES, sizeOf, type Name } from "../../cast/sprites";
import { shuffled } from "../../cast/turns";
import type { DesignProps } from "../../FooterDesign";
import Peek, { Copy } from "../../Peek";
import Foot from "../Foot";
import { useUp } from "../useUp";
import { BASE, drawer, FILL, HANG, holder, lit, PULL } from "./art";
import { FULL, GROUPS, H, NARROW, PAD, PX, RAIL, type Cell, type Group, type Plan } from "./plan";
import { AMPERSAND, setInMetal, setInWood } from "./type";
import "../designs.css";
import "./drawer.css";

/** a letter grid, its corner at (x, y) in the drawer's own pixels */
function Art({ rows, x = 0, y = 0, fill = FILL }: { rows: readonly string[]; x?: number; y?: number; fill?: Record<string, string> }) {
  const w = rows[0].length;
  return (
    <svg aria-hidden className="td-art" viewBox={`0 0 ${w} ${rows.length}`} width={w * PX} height={rows.length * PX} shapeRendering="crispEdges" style={{ left: x * PX, top: y * PX }}>
      {toPaths(rows, fill).map(({ letter, d }) => (
        <path key={letter} d={d} fill={fill[letter]} />
      ))}
    </svg>
  );
}

/** metal with the light on it */
const LIT = { ...FILL, a: FILL.v, m: FILL.x, c: "color-mix(in srgb, var(--glow-deep) 62%, #000)", b: FILL.z, W: FILL.n };

const PLANS = { full: FULL, narrow: NARROW } as const;
/** drawn once each, the first time they're needed */
const drawn = new Map<Plan, readonly string[]>();
const wood = (plan: Plan) => {
  if (!drawn.has(plan)) drawn.set(plan, drawer(plan));
  return drawn.get(plan)!;
};
const NAME = setInWood(PROFILE.name);
const HEADING = { explore: setInMetal("Explore"), elsewhere: setInMetal("Elsewhere"), contact: setInMetal("Contact") };
const TITLE = { explore: "Explore", elsewhere: "Elsewhere", contact: "Contact" };
/** where the drawer's front starts, which is a floor too */
const RAIL_TOP = H + HANG - RAIL;
const LABEL = 84;
const HOLDER = holder(LABEL);

/** as wide as the desk's floor, or the size down that fits */
const FITS = [["full", "(min-width: 1180px)"], ["narrow", "(min-width: 1000px)"]] as const;
const watch = (fn: () => void) => {
  const all = FITS.map(([, q]) => window.matchMedia(q));
  all.forEach((m) => m.addEventListener("change", fn));
  return () => all.forEach((m) => m.removeEventListener("change", fn));
};
const fits = () => FITS.find(([, q]) => window.matchMedia(q).matches)?.[0] ?? null;

/** the three on show, for as long as the page is open. Nobody till it's in
 *  the browser: the server can't know who */
let three: Record<Group, Name> | null = null;
const pick = () => {
  if (!three) {
    const [explore, elsewhere, contact] = shuffled(NAMES);
    three = { explore, elsewhere, contact };
  }
  return three;
};
const never = () => () => {};

const place = ({ x, y, w, h }: Cell): CSSProperties => ({ left: x * PX, top: (y + HANG) * PX, width: w * PX, height: h * PX });

/**
 * A printer's type drawer, hung on the wall for a display case: the words are
 * set in it, in type, and there's a figurine beside each lot of links. One
 * compartment's lit, by the way to get in touch, until something else is
 * pointed at. Then the light's there, and whoever's in it comes to life.
 */
export default function Drawer(props: DesignProps) {
  const size = useSyncExternalStore(watch, fits, () => "full" as const);
  const up = useUp();
  if (size) return <Case plan={PLANS[size]} up={up} {...props} />;
  // no room for it: the words alone
  return (
    <div>
      <div className="fd-columns">
        <Peek />
      </div>
      <Foot up={up}>{props.copyright}</Foot>
    </div>
  );
}

function Case({ plan, up, copyright }: DesignProps & { plan: Plan; up: () => void }) {
  const who = useSyncExternalStore(never, pick, () => null);
  const figures = useRef<Partial<Record<Group, FigureHandle | null>>>({});
  const [at, setAt] = useState<Group | null>(null);
  const [playing, setPlaying] = useState<Partial<Record<Group, boolean>>>({});
  /** the light stays with whoever's moving till they've finished */
  const others = GROUPS.some((g) => g !== "contact" && (at === g || playing[g]));
  const isLit = (g: Group) => at === g || !!playing[g] || (g === "contact" && !others);

  const point = (g: Group) => {
    setAt(g);
    figures.current[g]?.play();
  };
  const leave = () => setAt(null);
  const words = (g: Group, children: ReactNode) => {
    const pad = { left: PAD * PX, top: (plan.ledges[g].y - plan.words[g].y) * PX + 16 };
    return (
      <nav key={g} aria-labelledby={`drawer-${g}`} className="td-words" data-lit={isLit(g) || undefined} style={place(plan.words[g])}>
        <h2 id={`drawer-${g}`} className="sr-only">
          {TITLE[g]}
        </h2>
        <div
          className="absolute"
          style={pad}
          onPointerOver={(e) => (e.target as Element).closest("a, button") && at !== g && point(g)}
          onPointerOut={leave}
          onFocus={(e: FocusEvent) => e.target.matches(":focus-visible") && point(g)}
          onBlur={leave}
        >
          {children}
        </div>
      </nav>
    );
  };

  const { name } = plan.words;
  return (
    <div className="pt-3">
      <div className="td" style={{ width: plan.w * PX, height: (H + HANG) * PX }}>
        <Art rows={wood(plan)} />
        <Art rows={AMPERSAND} x={plan.words.explore.x + PAD} y={RAIL_TOP - AMPERSAND.length} />
        {GROUPS.map((g) => {
          const [cell, words, ledge] = [plan.figures[g], plan.words[g], plan.ledges[g]];
          const on = isLit(g);
          return (
            <div key={g}>
              {on && <Art rows={lit(cell)} x={cell.x} y={cell.y + HANG} />}
              <Art rows={HEADING[g]} x={words.x + PAD} y={ledge.y + HANG - HEADING[g].length} fill={on ? LIT : FILL} />
              <Art rows={BASE} x={cell.x + Math.round((cell.w - BASE[0].length) / 2)} y={cell.y + cell.h + HANG - BASE.length} />
            </div>
          );
        })}

        <div className="td-words" style={place(name)}>
          <p className="sr-only">{PROFILE.name}</p>
          <p className="pk-study absolute text-base leading-7 whitespace-nowrap" style={{ left: PAD * PX, top: (plan.ledges.name.y - name.y) * PX + 18 }}>
            <b>{PROFILE.program}</b> at the
            <br />
            University of <b>Waterloo</b>
          </p>
        </div>
        <Art rows={NAME} x={name.x + PAD} y={plan.ledges.name.y + HANG - NAME.length} />

        {words(
          "explore",
          <ul className="space-y-2">
            {SECTION_ORDER.map((id) => (
              <li key={id} className="h-7">
                <Link href={SECTIONS[id].route} className="td-link">
                  {SECTIONS[id].deskLabel}
                </Link>
              </li>
            ))}
          </ul>,
        )}
        {words(
          "elsewhere",
          <ul className="space-y-2">
            {(["GitHub", "LinkedIn"] as const).map((site) => (
              <li key={site} className="h-7">
                <a href={site === "GitHub" ? PROFILE.github : PROFILE.linkedin} target="_blank" rel="noreferrer" className="td-link">
                  {site}
                  <Icon name="openInNew" size={13} className="ml-1 inline align-[-0.05em] opacity-60" />
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              </li>
            ))}
            <li className="h-7">
              <Link href={PROFILE.resume} className="td-link">
                Résumé
              </Link>
            </li>
          </ul>,
        )}
        {words(
          "contact",
          <>
            <p className="text-[15px] leading-7 whitespace-nowrap">Got a role or a question?</p>
            <a href={`mailto:${PROFILE.email}`} className="td-link mt-1 !text-lg !leading-7">
              {PROFILE.email}
            </a>
            <Copy />
          </>,
        )}

        {who &&
          GROUPS.map((g) => {
            const cell = plan.figures[g];
            const { foot, h } = sizeOf(who[g]);
            return (
              <div key={g} onPointerEnter={(e) => e.pointerType === "mouse" && setAt(g)} onPointerLeave={leave}>
                <Figure
                  ref={(f) => {
                    figures.current[g] = f;
                  }}
                  who={who[g]}
                  px={PX}
                  lit={isLit(g)}
                  onPlay={(on) => setPlaying((p) => ({ ...p, [g]: on }))}
                  className="td-figure"
                  style={{ left: (cell.x + Math.round(cell.w / 2) - foot) * PX, top: (cell.y + cell.h + HANG - 2 - h) * PX }}
                />
              </div>
            );
          })}

        <Art rows={PULL} x={Math.round((plan.w - PULL[0].length) / 2)} y={RAIL_TOP + 3} />
        <Art rows={HOLDER} x={14} y={RAIL_TOP + 3} />
        <p className="td-label" style={{ left: (14 + 7) * PX, top: (RAIL_TOP + 5) * PX, width: LABEL * PX, height: 9 * PX }}>
          {copyright}
        </p>
        <button type="button" onClick={up} className="td-up" style={{ right: 14 * PX, top: RAIL_TOP * PX, height: RAIL * PX }}>
          Back to top <span aria-hidden>↑</span>
        </button>
      </div>
      {/* clear of the theme bar, which floats over the page's foot */}
      <div className="h-[60px]" />
    </div>
  );
}
