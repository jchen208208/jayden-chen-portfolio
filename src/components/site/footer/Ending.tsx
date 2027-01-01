"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode, type Ref } from "react";
import { FolderArt } from "@/components/desk/links/folder";
import { GitHub, LinkedIn } from "@/components/desk/links/logos";
import { drawGhost, GHOST, type Pose } from "@/components/desk/moves/ghostArt";
import { toPaths } from "@/components/desk/sections/pixelArt";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { FOOTER_TUCK } from "@/lib/deskScroll";
import { PROFILE } from "@/lib/site";
import { ADDRESS, boardsFor, paper, PAPERS, SHEET as CAMP, SITS, type Spot } from "./camp/things";
import { onThemeChange } from "./cast/colours";
import { load, show } from "./cast/shared";
import { journey, journeyLength } from "./journey";
import { layout, PX, ROOM_H } from "./layout";
import { INSIDE, OUTSIDE, picture } from "./picture";
import { ASLEEP, SAT } from "./room/art";
import { INK, type Rows } from "./shapes";
import { ELSEWHERE, EMAIL, PAGES, type Way } from "./ways";
import "./ending.css";

/** where something is on a sheet, in its pixels */
const at = ({ x, y, w, h }: Spot): CSSProperties => ({ left: x * PX, top: y * PX, width: w * PX, height: h * PX });

function Go({ way, className, style, children, name }: { way: Way; className: string; style?: CSSProperties; children: ReactNode; name?: string }) {
  const props = { className, style, "aria-label": name };
  if (way.href.startsWith("/")) return <Link href={way.href} {...props}>{children}</Link>;
  return <a href={way.href} {...props} {...(way.away && { target: "_blank", rel: "noreferrer" })}>{children}</a>;
}

function Art({ rows, className }: { rows: Rows; className?: string }) {
  return (
    <svg aria-hidden className={className} viewBox={`0 0 ${rows[0].length} ${rows.length}`} shapeRendering="crispEdges">
      {toPaths(rows, INK).map(({ letter, d }) => (
        <path key={letter} d={d} fill={INK[letter]} />
      ))}
    </svg>
  );
}

const [BOARDS, PAPER, LIT] = [boardsFor(PAGES.map((p) => p.label)), paper(false), paper(true)];
const PICTURES: readonly ReactNode[] = [<GitHub key="g" />, <LinkedIn key="l" />, <FolderArt key="r" px={2} />];
const [WHO, HOST] = EMAIL.label.split("@");

/** what's to read at the camp, over the drawing of that: the pages on the signpost, the
 *  address on the mailbox, and the rest on the notice board */
function Words({ ref, style }: { ref?: Ref<HTMLElement>; style?: CSSProperties }) {
  return (
    <nav ref={ref} aria-label="Footer" className="end-words" style={{ width: CAMP.w * PX, height: CAMP.h * PX, ...style }}>
      <ul>
        {PAGES.map((way, i) => (
          <li key={way.href}>
            <Go way={way} className="end-board" style={at(BOARDS[i])}>
              {way.label}
            </Go>
          </li>
        ))}
        <li>
          <Go way={EMAIL} className="end-address" style={at(ADDRESS)} name={EMAIL.label}>
            <span>{WHO}</span>
            <span>@{HOST}</span>
          </Go>
        </li>
        {ELSEWHERE.map((way, i) => (
          <li key={way.href}>
            <Go way={way} className="end-paper" style={at(PAPERS[i])}>
              <Art rows={PAPER} />
              <Art rows={LIT} className="end-lit" />
              <span className="end-picture">{PICTURES[i]}</span>
              <span>{way.label}</span>
            </Go>
          </li>
        ))}
      </ul>
    </nav>
  );
}

const Copyright = ({ ref }: { ref?: Ref<HTMLParagraphElement> }) => (
  // in the window's corner, level with the theme bar in the other one
  <p ref={ref} className="absolute bottom-0 left-0 flex h-[63px] items-center pl-5 font-screen text-[1.25rem] leading-none text-ink-soft">
    © {new Date().getFullYear()} {PROFILE.name}
  </p>
);

/** the other corner of the desk's room, under the sign-off, and the camp that's out of its
 *  window: the last of the page's scroll goes from the one to the other, after the ghost
 *  (`journey`). The ways on from here are at the camp */
export default function Ending() {
  const reduced = usePrefersReducedMotion();
  // (a window as narrow as that has no ghost by the "Hi!" to go after)
  const narrow = useMediaQuery("(max-width: 767.98px)");
  return reduced || narrow ? <Still narrow={narrow} /> : <Moving />;
}

function Moving() {
  const runway = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const words = useRef<HTMLElement>(null);
  const snores = useRef<HTMLDivElement>(null);
  const mark = useRef<HTMLParagraphElement>(null);

  useEffect(() => journey({ runway: runway.current!, stage: stage.current!, canvas: canvas.current!, words: words.current!, snores: snores.current!, mark: mark.current! }), []);

  return (
    <div ref={runway} className="pointer-events-none relative" style={journeyLength(FOOTER_TUCK)}>
      <div
        ref={stage}
        data-scene="ending"
        className="sticky top-0 h-screen overflow-clip"
        // got to with the keyboard, they're at the end of the page
        onFocus={() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" })}
      >
        <canvas ref={canvas} aria-hidden className="absolute inset-0 h-full w-full" />
        <div ref={snores} aria-hidden className="absolute top-0 left-0 origin-top-left">
          {[0, 1].map((n) => (
            <span key={n} className="end-snore" style={{ left: (ASLEEP.x + 24 + n * 5) * PX, top: (ASLEEP.y - 38 - n * 7) * PX, fontSize: 20 + n * 8, animationDelay: `${n * 0.5}s` }}>
              z
            </span>
          ))}
        </div>
        <Words ref={words} style={{ transform: "translateY(100vh)" }} />
        <Copyright ref={mark} />
      </div>
    </div>
  );
}

/* ── with nothing moving ───────────────────────────────────────────────────── */

/** the ghost off the desk, as rows of letters */
function ghostly(pose: Partial<Pose>): Rows {
  const sheet = Array.from({ length: GHOST.h }, () => Array<string>(GHOST.w).fill("."));
  drawGhost({ lean: 0, look: 1, ...pose }, (x, y, l) => (sheet[y][x] = { w: "W", p: "v", k: "k" }[l] ?? "."));
  return sheet.map((r) => r.join(""));
}
const SAT_THERE = ghostly({ reach: 1 });

/** one of the two, as it is once the ghost's sat there */
function Scene({ of, h, children }: { of: "room" | "camp"; h: string; children?: ReactNode }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });

  useEffect(() => {
    const cv = canvas.current!;
    const drawn = picture();
    const draw = () => {
      const [w, tall] = [cv.clientWidth, cv.clientHeight];
      if (!w || !tall) return;
      const k = Math.min(window.devicePixelRatio || 1, 2);
      [cv.width, cv.height] = [Math.round(w * k), Math.round(tall * k)];
      drawn.draw(cv.getContext("2d")!, k, layout(w, tall), of === "room" ? INSIDE : OUTSIDE);
      setSize({ w, h: tall });
    };
    const sized = new ResizeObserver(draw);
    sized.observe(cv);
    const unwatch = onThemeChange(() => {
      drawn.relight();
      draw();
    });
    const leave = show(draw);
    load().catch(() => {});
    return () => {
      sized.disconnect();
      unwatch();
      leave();
    };
  }, [of]);

  const where = size.w ? layout(size.w, size.h) : null;
  const place = where && (of === "room" ? where.room : where.land("camp", 1, 1));
  const head = of === "room" ? SAT : SITS;
  // the ghost's pixels are two of the picture's
  const ghost = { x: head.x - GHOST.x * 2, y: head.y - GHOST.y * 2, w: GHOST.w * 2, h: GHOST.h * 2 };
  return (
    <div data-scene={of} className="relative overflow-clip" style={{ height: h }}>
      <canvas ref={canvas} aria-hidden className="absolute inset-0 h-full w-full" />
      <div className="absolute top-0 left-0 origin-top-left" style={place ? { transform: `translate(${place.x}px, ${place.y}px) scale(${place.px / PX})` } : { visibility: "hidden" }}>
        <div className="absolute" style={at(ghost)}>
          <Art rows={SAT_THERE} />
        </div>
        {children}
      </div>
    </div>
  );
}

function Still({ narrow }: { narrow: boolean }) {
  return (
    <>
      <Scene of="room" h={narrow ? `calc(${((ROOM_H - 63) / 1284) * 100}vw + 63px)` : `${ROOM_H}px`} />
      {/* (too small to read, in a window like that) */}
      {narrow && (
        <nav aria-label="Footer" className="px-5 pb-10 font-screen text-2xl leading-tight">
          <ul className="flex flex-wrap justify-center gap-x-6 gap-y-2">
            {[...PAGES, ...ELSEWHERE, EMAIL].map((way) => (
              <li key={way.href}>
                <Go way={way} className="text-ink hover:text-[var(--glow)] focus-visible:text-[var(--glow)]">
                  {way.label}
                </Go>
              </li>
            ))}
          </ul>
        </nav>
      )}
      <div className="relative">
        <Scene of="camp" h={narrow ? "max(70vw, 260px)" : "min(100vh, 1100px)"}>
          {!narrow && <Words />}
        </Scene>
        <Copyright />
      </div>
    </>
  );
}
