"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type MouseEvent as ReactMouseEvent,
} from "react";
import { createPortal, flushSync } from "react-dom";
import Lenis from "lenis";
import { getFontEmbedCSS, toCanvas } from "html-to-image";
import {
  DESK_PX,
  DESK_VIEWBOX,
  PLANT_TOP,
  SCREENS,
  SPEAKER_RECT,
  deskUnits,
  percentBox,
  type Rect,
  type ScreenSpec,
} from "@/lib/desk";
import type { Track } from "@/lib/playlist";
import { SECTIONS, type SectionId } from "@/lib/site";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import DeskSvg from "./DeskSvg";
import { Back, Front, InLayer, Near } from "./moves/Layer";
import type { Layers } from "./moves/move";
import DeskCardList from "./DeskCardList";
import ScreenCard from "./ScreenCard";
import ScreenLabel from "./ScreenLabel";
import ScreenMosaic from "./ScreenMosaic";
import SpeakerPopup from "./SpeakerPopup";
import {
  SectionBackdrop,
  SectionTitle,
  backdropCoversGround,
  hasBackdrop,
  sectionCards,
} from "./sections";

/**
 * The desk, its four clickable screens, and the fullscreen view each one
 * opens into.
 *
 * Every screen follows the same grammar, so the four sections read as one
 * system with four different contents:
 *
 *   on the desk — the section's route (`/projects`) on the glass in the
 *                 screen face (VT323), its letters spinning in like slot
 *                 reels on load (`ScreenLabel`), over a mosaic of amber
 *                 rectangular tiles laid in the pixel desk's pixels
 *                 (`ScreenMosaic`); on hover the tiles step a pixel apart,
 *                 and a spotlight keeps that screen lit while the other
 *                 three dim (globals.css)
 *   on click    — the mosaic's tiles retract into the glass's nearest
 *                 edges, starting from where it was hit,
 *                 then one smooth zoom from the click point to a centred
 *                 fullscreen title, a quick glide up into a header, then the
 *                 section's cards unfurl beneath it with a macOS genie warp
 *   opened      — header + a row of `ScreenCard`s; only the card bodies differ
 *                 per section (see `sections/`)
 *
 * This is an illusion, not a literal camera zoom: continuously scaling the
 * whole pixel desk up to fill the viewport would crop it unevenly
 * (its aspect ratio rarely matches the viewport's) and drag along whatever
 * scroll-driven transform `DeskStage` has applied to an ancestor. Instead, a
 * separate, purpose-built fullscreen view fades/scales in from the click
 * point, portaled straight to `<body>` so it isn't nested inside — and
 * doesn't inherit — any transformed ancestor.
 */

/** eases like the "expo out" curve most CSS zoom-in effects use — a fast
 *  start that settles in slowly, which is what makes a scale read as a
 *  deliberate zoom instead of a snap */
const ZOOM_EASE = "cubic-bezier(0.16, 1, 0.3, 1)";
const ZOOM_MS = 900;

/** The two-stage opening: one smooth, uninterrupted zoom straight from the
 *  click point to centred-fullscreen, then — once open — a quick glide up to
 *  sit near the top of the page, like a label growing into a full-page title
 *  that settles into a header, leaving the rest of the page for the cards. */
type OverlayStage = "closed" | "center" | "top";
const LIFT_STAGE_TIMING: Record<Exclude<OverlayStage, "closed">, { ms: number; ease: string }> =
  {
    center: { ms: ZOOM_MS, ease: ZOOM_EASE },
    top: { ms: 400, ease: "cubic-bezier(0.4, 0, 0.2, 1)" },
  };
/** the glide-up starts before the zoom-to-centre transition fully settles
 *  (it's still finishing its last bit of ease-out), so the two motions
 *  overlap slightly instead of the glide only kicking in once the zoom has
 *  come to a complete stop. */
const LIFT_GLIDE_DELAY_MS = 620;
/** a section's backdrop (Skills' mat) fades in over this long once the
 *  header starts gliding up */
const BACKDROP_FADE_MS = 500;
/** The minimum gap above the cards (from the header) and below them (from the
 *  bottom of the screen). The cards take `CARD_HEIGHT_SCALE` of what's left
 *  between the two, so the gap below ends up a little larger. */
const CARD_V_GAP = 40;
/** the cards take this share of the height left between the header gap and
 *  the bottom gap, leaving the rest as extra room under the row */
const CARD_HEIGHT_SCALE = 0.88;
/** how far the whole row (cards and everything in them) is moved down from
 *  just under the header, in px — never more than the spare room under the
 *  row, so the bottom gap never drops below `CARD_V_GAP` */
const CARD_TOP_SHIFT = 28;
/** how far the header glides up from the centre of the screen */
const HEADER_LIFT_VH = 39;
/** more cards than this wrap onto a second row */
const MAX_CARDS_PER_ROW = 4;

/** the cards pop in with an actual macOS "genie" warp —
 *  https://harshil.net/blog/recreating-the-mac-genie-effect — all at once, on
 *  one shared clock. `clip-path` can only move straight-line vertices, which
 *  reads as a shape shrinking in place; the real genie look comes from each
 *  horizontal row of the card travelling to the pinch point at ITS OWN pace
 *  (rows nearer the pinch point start moving sooner) with x and y easing
 *  independently, which is what makes the middle "belly" out while the ends
 *  taper — a fabric being pulled through a point, not a rectangle shrinking.
 *  The card itself (border, title strip, body) is what gets warped: it's
 *  snapshotted to a bitmap once, then drawn onto a single <canvas> band by
 *  band every frame — see `drawGenieFrame` — so everything travels as one
 *  object and each frame is only a few hundred cheap `drawImage` calls.
 *  (Warping live DOM copies of the card instead meant dozens of full card
 *  clones, each its own GPU layer — visibly laggy.) */
const GENIE_MS = 300;
/** height (card px) of each horizontal band of the snapshot drawn per
 *  frame — thin enough that the stepped edges read as one smooth curve */
const GENIE_BAND_PX = 2;
const clamp01 = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** ease-in-out-sine — used for both each row's horizontal (width) and
 *  vertical (position) motion. Ease-out-expo covered half its distance in
 *  the first 10% of the timeline, so each card leapt out of the pinch point
 *  too fast to see where it came from. Sine starts slowly — the card is
 *  visibly born at the centre of the page and pulled out from there — and
 *  its speed tapers all the way back to zero, so it still settles without
 *  a snap (unlike cubic, whose deceleration is crammed into the end). */
const easeInOutSine = (t: number) => -(Math.cos(Math.PI * t) - 1) / 2;

type GeniePoint = { x: number; y: number };

/** where one card-local row (`row` px down from the card's top) sits at
 *  `rawT`: how far along that row is (staggered by its position, 0 = top
 *  row moves first), and where its left/right edges and y-position sit
 *  between the pinch point and the row's final place in `rect`. */
function genieRow(rect: Rect, pinch: GeniePoint, rawT: number, row: number) {
  const r = row / rect.h;
  // A row that starts later squeezes its whole curve into the time left;
  // sine still eases to a stop, so a wider stagger here exaggerates the
  // bellied, pulled-through-a-point shape without the last rows snapping.
  const xStart = r * 0.5;
  const xT = easeInOutSine(clamp01((rawT - xStart) / (1 - xStart), 0, 1));
  const yStart = r * 0.25;
  const yT = easeInOutSine(clamp01((rawT - yStart) / (1 - yStart), 0, 1));
  return {
    left: lerp(pinch.x, rect.x, xT),
    right: lerp(pinch.x, rect.x + rect.w, xT),
    y: lerp(pinch.y, rect.y + row, yT),
  };
}

/** draws one frame of one card's genie unfurl: the card's snapshot `img` is
 *  cut into `GENIE_BAND_PX`-tall bands, and each band [a, b) is stretched
 *  between row `a`'s and row `b`'s current genie positions. Stacked, the
 *  bands trace the bellied silhouette with the card's real content riding
 *  along inside. At rawT = 1 every band lands on its resting place, i.e.
 *  the card's exact layout. */
function drawGenieFrame(
  ctx: CanvasRenderingContext2D,
  img: HTMLCanvasElement,
  rect: Rect,
  pinch: GeniePoint,
  rawT: number,
) {
  const srcPerRow = img.height / rect.h;
  let top = genieRow(rect, pinch, rawT, 0);
  for (let a = 0; a < rect.h; a += GENIE_BAND_PX) {
    const b = Math.min(a + GENIE_BAND_PX, rect.h);
    const bottom = genieRow(rect, pinch, rawT, b);
    const left = (top.left + bottom.left) / 2;
    const width = (top.right + bottom.right) / 2 - left;
    const height = bottom.y - top.y;
    // skip slivers, and never draw a band flipped (upside-down glyphs)
    if (width >= 0.5 && height > 0) {
      // +0.5px overlap so neighbouring bands' antialiased edges don't leave
      // faint seams between them
      ctx.drawImage(img, 0, a * srcPerRow, img.width, (b - a) * srcPerRow, left, top.y, width, height + 0.5);
    }
    top = bottom;
  }
}

/** the lamp's pull chain, in desk viewBox units — a generous hit box round
 *  the chain of beads `DeskSvg` draws: one pixel column (x 1012–1016) hanging
 *  from the shade's rim at y 172 to its handle at y 188–196, 204 pulled. */
const LAMP_CHAIN_HIT: Rect = { x: 1002, y: 165, w: 22, h: 42 };

/** how long a pull holds the chain down (`DeskSvg` spreads its beads and
 *  drops the handle two pixels) before the light flips and it snaps back */
const CHAIN_PULL_MS = 150;
/** left alone, the lamp switches itself on now and then (a random wait in
 *  this range, ms)… */
const LAMP_IDLE_ON_MS: [number, number] = [20_000, 40_000];
/** …and back off a little later */
const LAMP_IDLE_OFF_MS: [number, number] = [6_000, 10_000];

/** the PC's power button (`DeskSvg`'s 2 × 2 pixels at 548–556, 472–480),
 *  with a generous hit box — it's only 8 units across */
const PC_BUTTON_HIT: Rect = { x: 540, y: 464, w: 24, h: 24 };
/** left alone, the fans light up now and then (a random wait in this range,
 *  ms)… */
const PC_IDLE_ON_MS: [number, number] = [12_000, 28_000];
/** …and go dark again a while later */
const PC_IDLE_OFF_MS: [number, number] = [8_000, 14_000];

/** the 3D printer's dial — its print button (`DeskSvg`'s 5 × 5 pixels at
 *  244–264, 616–636), with a hit box a little bigger all round */
const PRINT_BUTTON_HIT: Rect = { x: 238, y: 610, w: 32, h: 32 };

/** the office chair, base and all (`DeskSvg`'s pixels at 720–904, 384–662):
 *  the pointer coming onto it swivels it slightly. Below every screen's
 *  glass (the lowest ends at 376), so it never takes a screen's hover. */
const CHAIR_HIT: Rect = { x: 716, y: 384, w: 192, h: 278 };

/** the speaker's popup, in desk units: how far it runs to the right from
 *  the speaker's left edge — out over the plant — and how far its bottom
 *  stands clear above the plant's tallest leaf, so it never covers it */
const SPEAKER_POPUP_W = 300;
const SPEAKER_POPUP_CLEAR = 12;
/** …which sets the gap it leaves above the speaker (never less than 10) */
const SPEAKER_POPUP_GAP = Math.max(10, SPEAKER_RECT.y - (PLANT_TOP - SPEAKER_POPUP_CLEAR));
/** the section route on each glass, in desk units — one size for all four.
 *  VT323 is 0.4em a letter, so "/experience" (the longest) runs ~177 across
 *  the 200-wide glass with the tracking below. */
const SCREEN_LABEL_SIZE = 34;
const SCREEN_LABEL_TRACKING = "0.08em";
/** the glass's outline: its rect less a pixel at each corner, which the
 *  bezel keeps (the pixel desk's openings are cut that way), so nothing on
 *  the glass ever covers the bezel */
function glassClip({ w, h }: Rect) {
  const x = `${(DESK_PX / w) * 100}%`;
  const y = `${(DESK_PX / h) * 100}%`;
  const rx = `calc(100% - ${x})`;
  const by = `calc(100% - ${y})`;
  return `polygon(${x} 0, ${rx} 0, ${rx} ${y}, 100% ${y}, 100% ${by}, ${rx} ${by}, ${rx} 100%, ${x} 100%, ${x} ${by}, 0 ${by}, 0 ${y}, ${x} ${y})`;
}
/** each screen's own mosaic layout */
const MOSAIC_SEED: Record<SectionId, number> = { projects: 7, skills: 19, experience: 31, about: 43 };
/** a click retracts the mosaic's tiles into the glass's edges, and the
 *  section only starts zooming open this long after — as the last are going
 *  in (the retraction runs 240ms, `.mosaic-tile`, the farthest setting off
 *  up to 60ms late), so they're seen going before the view covers them */
const BURST_LEAD_MS = 280;

export default function DeskScene({
  className,
  tracks,
  layers,
}: {
  className?: string;
  /** the room apart, for a scroll that has depth (`moves/`) */
  layers?: Layers;
  /** the speaker's songs (`lib/itunes`) */
  tracks: Track[];
}) {
  const [openId, setOpenId] = useState<SectionId | null>(null);
  const [lampOn, setLampOn] = useState(false);
  const [chainPulled, setChainPulled] = useState(false);
  const [pcFans, setPcFans] = useState(false);
  // the 3D printer: which print it's on, and whether one's running
  const [printRun, setPrintRun] = useState(0);
  const [printing, setPrinting] = useState(false);
  // how many times the pointer has come onto the chair (`DeskChair`)
  const [chairNudge, setChairNudge] = useState(0);
  const [origin, setOrigin] = useState({ x: 50, y: 50 });
  // How big the clicked screen's glass was on screen, as a fraction of the
  // viewport — the fullscreen content starts at this scale (roughly the
  // source element's own size) instead of from an invisible speck, so it
  // reads as that same content growing to fill the screen, not something new
  // popping in.
  const [startScale, setStartScale] = useState(0.05);
  // The section last opened. Never cleared back to null (just left showing
  // whatever was last opened, hidden behind the closed overlay): the header
  // below is one persistent element whose `transform` is simply reassigned,
  // and unmounting it would leave the next open with no prior frame to
  // transition from — it would snap straight to its target scale instead of
  // animating.
  const [content, setContent] = useState<SectionId | null>(null);
  // Drives the persistent wrapper's transform: "closed" → "center" on click,
  // then on to "top" once fully open (see `openScreen`).
  const [stage, setStage] = useState<OverlayStage>("closed");
  const stageTimers = useRef<number[]>([]);
  // Measured once the header has finished gliding up, so the cards below it
  // can sit exactly where "equal gap above, equal gap below" actually lands
  // for the header's real (responsive) size — rather than a guessed CSS
  // position.
  const headerRef = useRef<HTMLDivElement>(null);
  const [boxLayout, setBoxLayout] = useState<{ top: number; height: number } | null>(null);
  // The canvas the genie warp is drawn on, every card at once — see the
  // effect below. The real cards stay invisible (see `cardsRevealed`) until
  // the warp reaches rawT=1, at which point it has landed exactly on the
  // cards' resting layout, so swapping the canvas frame for the real cards is
  // seamless.
  const genieCanvasRef = useRef<HTMLCanvasElement>(null);
  // the element carrying the zoom/glide transform — watched for
  // `transitionend` so the cards are measured against a settled header
  const liftRef = useRef<HTMLDivElement>(null);
  const cardGridRef = useRef<HTMLDivElement>(null);
  // the real (resting) cards and the overlay they sit in — measured to get
  // each warp's exact end rect and pinch point
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const overlayRef = useRef<HTMLDivElement>(null);
  const [cardsRevealed, setCardsRevealed] = useState(false);
  // how many times a screen has been opened — keys the header title
  const [opens, setOpens] = useState(0);
  // each screen's glass button, which the zoom is measured from
  const glassRefs = useRef<Partial<Record<SectionId, HTMLButtonElement | null>>>({});
  const reduced = usePrefersReducedMotion();
  // `document.body` doesn't exist during SSR — this flips to true only once
  // mounted on the client, without a setState-in-effect.
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );

  const clearStageTimers = useCallback(() => {
    for (const id of stageTimers.current) window.clearTimeout(id);
    stageTimers.current = [];
  }, []);

  useEffect(() => clearStageTimers, [clearStageTimers]);

  // No scroll lock here: toggling `overflow: hidden` on <html> makes Chrome
  // reset `window.scrollY` to 0 the instant it happens. `DeskStage` reads
  // `window.scrollY` on every scroll/resize to position the desk, so that
  // reset made it visibly snap to its "resting" (unscrolled) frame the moment
  // a screen opened, and it never scrolled back once closed. The fullscreen
  // overlay is opaque, so background scroll while it's open is harmless.

  const openScreen = useCallback(
    (s: ScreenSpec) => {
      // the zoom grows out of the glass itself
      const glass = glassRefs.current[s.id];
      if (!glass) return;
      const box = glass.getBoundingClientRect();
      setOrigin({
        x: ((box.left + box.width / 2) / window.innerWidth) * 100,
        y: ((box.top + box.height / 2) / window.innerHeight) * 100,
      });
      // Match the fullscreen view's starting size to how big the little screen
      // actually looked, so it visibly grows from there rather than from a dot.
      setStartScale(
        Math.max(0.03, Math.min(box.width / window.innerWidth, box.height / window.innerHeight)),
      );
      setContent(s.id);
      setOpens((n) => n + 1);
      // a long section may have been left scrolled down last time
      overlayRef.current?.scrollTo(0, 0);
      setOpenId(s.id);
      // a print stops where it is (the printer back as it stands) rather
      // than run on under the view
      setPrinting(false);

      clearStageTimers();
      setStage("center");
      // One smooth zoom straight to centred-fullscreen, then — just before
      // it's fully settled — glide up to the header spot.
      stageTimers.current.push(
        window.setTimeout(() => setStage("top"), reduced ? 0 : LIFT_GLIDE_DELAY_MS),
      );
    },
    [clearStageTimers, reduced],
  );

  // The screen whose mosaic has burst, and where it was hit (in its inner
  // glass's desk units). Set on click, cleared on close — which flies the
  // pieces back in as the desk comes back into view.
  const [burst, setBurst] = useState<{ id: SectionId; x: number; y: number } | null>(null);

  const clickScreen = useCallback(
    (s: ScreenSpec, e: ReactMouseEvent<HTMLButtonElement>) => {
      // one at a time — a second click while the first is bursting is ignored
      if (burst) return;
      if (reduced) {
        openScreen(s);
        return;
      }
      const box = e.currentTarget.getBoundingClientRect();
      // a keyboard press has no pointer (`detail` 0): burst from the centre
      const fx = e.detail === 0 ? 0.5 : (e.clientX - box.left) / box.width;
      const fy = e.detail === 0 ? 0.5 : (e.clientY - box.top) / box.height;
      setBurst({ id: s.id, x: fx * s.glass.w, y: fy * s.glass.h });
      stageTimers.current.push(window.setTimeout(() => openScreen(s), BURST_LEAD_MS));
    },
    [burst, reduced, openScreen],
  );

  const close = useCallback(() => {
    clearStageTimers();
    setStage("closed");
    setOpenId(null);
    setBoxLayout(null);
    setCardsRevealed(false);
    setBurst(null);
  }, [clearStageTimers]);

  // A pull yanks the chain down, flips the light once it bottoms out, then
  // lets the chain spring back. A pull that lands mid-yank is ignored — the
  // chain is already down. Reduced motion just flips the light.
  const pullTimer = useRef<number | null>(null);
  // whether the lamp's current "on" came from the idle timer rather than a
  // click — only those get switched back off by it
  const lampOnByIdle = useRef(false);
  const pullChain = useCallback(
    (byIdle: boolean) => {
      if (pullTimer.current !== null) return;
      lampOnByIdle.current = byIdle;
      if (reduced) {
        setLampOn((v) => !v);
        return;
      }
      setChainPulled(true);
      pullTimer.current = window.setTimeout(() => {
        pullTimer.current = null;
        setChainPulled(false);
        setLampOn((v) => !v);
      }, CHAIN_PULL_MS);
    },
    [reduced],
  );
  useEffect(
    () => () => {
      if (pullTimer.current !== null) window.clearTimeout(pullTimer.current);
      pullTimer.current = null;
    },
    [],
  );
  const toggleLamp = useCallback(() => pullChain(false), [pullChain]);

  // Left alone, the lamp pulls its own chain now and then, and pulls it
  // again a few seconds later to switch back off. One the visitor switched
  // on stays on until they pull it again. Skipped for reduced motion, since
  // the light would flash on and off unbidden — and while a section is open
  // over the desk, where no one would see it.
  useEffect(() => {
    if (reduced || openId !== null || (lampOn && !lampOnByIdle.current)) return;
    const [min, max] = lampOn ? LAMP_IDLE_OFF_MS : LAMP_IDLE_ON_MS;
    const id = window.setTimeout(() => pullChain(true), min + Math.random() * (max - min));
    return () => window.clearTimeout(id);
  }, [lampOn, reduced, pullChain, openId]);

  // The PC's fans work like the lamp: the power button toggles them, and left
  // alone they light up now and then and go dark again.
  const pcOnByIdle = useRef(false);
  const togglePcFans = useCallback(() => {
    pcOnByIdle.current = false;
    setPcFans((v) => !v);
  }, []);
  // As with the lamp, fans the visitor switched on stay on until they switch
  // them off, and reduced motion never lights them unbidden — nor does a
  // section open over the desk.
  useEffect(() => {
    if (reduced || openId !== null || (pcFans && !pcOnByIdle.current)) return;
    const [min, max] = pcFans ? PC_IDLE_OFF_MS : PC_IDLE_ON_MS;
    const id = window.setTimeout(() => {
      pcOnByIdle.current = true;
      setPcFans(!pcFans);
    }, min + Math.random() * (max - min));
    return () => window.clearTimeout(id);
  }, [pcFans, reduced, openId]);

  // The printer's dial starts a print; pressed mid-print, it does nothing —
  // the print runs to the end. Prints only on a press, never by itself.
  const startPrint = useCallback(() => {
    if (printing) return;
    setPrintRun((n) => n + 1);
    setPrinting(true);
  }, [printing]);
  const printed = useCallback(() => setPrinting(false), []);

  const zoomed = openId !== null;
  // Experience and About run past the screen's bottom, so their overlay
  // scrolls, and gets its own Lenis to smooth it. `data-lenis-prevent` comes
  // off for it — that attribute is read from the whole event path by *every*
  // Lenis, so leaving it on would mute this instance too; the wheel handler
  // below keeps the events off the page-level Lenis instead.
  const smoothOverlay = zoomed && (content === "experience" || content === "about") && !reduced;
  useEffect(() => {
    const wrapper = overlayRef.current;
    const grid = cardGridRef.current;
    if (!smoothOverlay || !wrapper || !grid) return;
    const lenis = new Lenis({ wrapper, content: grid, autoRaf: true });
    // Lenis measures the scroll limit once and prevents the wheel's default
    // whatever that limit is, so a stale zero leaves the view frozen. The
    // overlay's own box never resizes (it is fixed inset-0) — the card grid
    // is what grows as entries open, so its size is what we watch, and it is
    // re-measured as the open animation runs rather than after it.
    const ro = new ResizeObserver(() => lenis.resize());
    ro.observe(grid);
    const stopPageLenis = (e: WheelEvent) => e.stopPropagation();
    wrapper.addEventListener("wheel", stopPageLenis);
    return () => {
      ro.disconnect();
      wrapper.removeEventListener("wheel", stopPageLenis);
      lenis.destroy();
    };
  }, [smoothOverlay]);
  const cards = content ? sectionCards(content, { layout: "row", active: zoomed }) : [];
  const cardCount = cards.length;
  const columns = Math.min(cardCount, MAX_CARDS_PER_ROW);
  const rowMaxWidth = cards[0]?.maxWidth;
  const rowFitsContent = cards[0]?.fitContent ?? false;
  const rowOwnEntrance = cards[0]?.ownEntrance ?? false;
  const rowGapAbove = cards[0]?.gapAbove;
  const headerDrop = cards[0]?.headerDrop ?? 0;
  const backdrop = content !== null && hasBackdrop(content);
  // a backdrop that fills the view (Skills' mat) takes the ground's clicks
  const groundCovered = content !== null && backdropCoversGround(content);

  const overlayTransform =
    stage === "closed"
      ? `scale(${startScale})`
      : stage === "top"
        ? headerDrop // glide up to sit high on the page
          ? `scale(1) translateY(calc(${headerDrop}px - ${HEADER_LIFT_VH}vh))`
          : `scale(1) translateY(-${HEADER_LIFT_VH}vh)`
        : "scale(1)";
  // Pivots on the click point while zooming in and out, and on the viewport
  // centre once open, so the glide-up stays centred horizontally.
  const overlayOrigin = stage === "top" ? "50% 50%" : `${origin.x}% ${origin.y}%`;
  const overlayTiming = stage === "closed" ? { ms: ZOOM_MS, ease: ZOOM_EASE } : LIFT_STAGE_TIMING[stage];
  const transitionMs = reduced ? 0 : overlayTiming.ms;

  // Wait for the header's own glide-up transition to actually finish, then
  // measure its real (responsive) resting position so the cards below it can
  // use an equal gap above and below by construction. Once that's known,
  // measure each card's own final rect and run the genie warp for all of
  // them at once — see `drawGenieFrame` above — each unfurling from the exact
  // centre of the page, revealing the real cards only once the shared warp
  // finishes.
  useEffect(() => {
    if (content === null || stage !== "top") return;
    let cancelled = false;
    let rafId = 0;

    const canvas = genieCanvasRef.current;

    const run = async () => {
      const header = headerRef.current;
      if (!header || !canvas) return;
      const headerBottom = header.getBoundingClientRect().bottom;
      const baseTop = headerBottom + CARD_V_GAP;
      // most of what's left between the header gap and the bottom gap is the
      // cards' — see `CARD_HEIGHT_SCALE`
      const available = window.innerHeight - baseTop - CARD_V_GAP;
      const height = available * CARD_HEIGHT_SCALE;
      const top =
        rowGapAbove !== undefined
          ? headerBottom + rowGapAbove
          : baseTop + Math.min(CARD_TOP_SHIFT, available - height);
      // `flushSync` commits the new layout to the DOM right now, so the
      // (still invisible) real cards can be measured at their actual final
      // rects below. Each warp then ends exactly where its card already
      // sits, with no settling nudge once the real card takes over. Working
      // the rects out by hand from the CSS numbers instead drifted by a few
      // px: `vw` and `window.innerWidth` both count the page scrollbar, but
      // this fixed overlay's width doesn't.
      flushSync(() => setBoxLayout({ top, height }));
      // a section that animates itself in (Experience's rows drop one after
      // another) just wants to be shown, now that it has its final layout
      if (rowOwnEntrance) {
        flushSync(() => setCardsRevealed(true));
        return;
      }
      if (reduced) {
        flushSync(() => setCardsRevealed(true));
        return;
      }
      // All in the overlay's own coordinates, which is what the canvas
      // (absolutely positioned inside it) draws in.
      const overlay = overlayRef.current!.getBoundingClientRect();
      const els = cardRefs.current
        .slice(0, cardCount)
        .filter((c): c is HTMLDivElement => c !== null);
      const rects: Rect[] = els.map((card) => {
        const r = card.getBoundingClientRect();
        return { x: r.left - overlay.left, y: r.top - overlay.top, w: r.width, h: r.height };
      });
      // centre of the overlay itself (not `window.innerWidth`, for the same
      // scrollbar reason)
      const pinch: GeniePoint = { x: overlay.width / 2, y: overlay.height / 2 };

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = overlay.width * dpr;
      canvas.height = overlay.height * dpr;
      const ctx = canvas.getContext("2d")!;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Snapshot every card up front, at its final size — they're laid out
      // but invisible (opacity 0), so the snapshot's own root gets opacity 1.
      // The font CSS is gathered once and shared by all of them.
      let snapshots: HTMLCanvasElement[];
      try {
        const fontEmbedCSS = await getFontEmbedCSS(els[0]);
        snapshots = await Promise.all(
          els.map((card) =>
            toCanvas(card, { pixelRatio: dpr, fontEmbedCSS, style: { opacity: "1" } }),
          ),
        );
      } catch {
        // can't snapshot — just show the cards unanimated
        if (!cancelled) setCardsRevealed(true);
        return;
      }
      if (cancelled) return;

      // Every card shares one clock: same start frame, same end frame.
      let start: number | null = null;
      const frame = (ts: number) => {
        if (cancelled) return;
        if (start === null) start = ts;
        const rawT = clamp01((ts - start) / GENIE_MS, 0, 1);
        ctx.clearRect(0, 0, overlay.width, overlay.height);
        if (rawT < 1) {
          rects.forEach((rect, i) => drawGenieFrame(ctx, snapshots[i], rect, pinch, rawT));
          rafId = requestAnimationFrame(frame);
        } else {
          // Fully open: the canvas was just cleared, and `flushSync` reveals
          // the real cards in this same frame, so there's never a frame with
          // neither (or both) showing.
          flushSync(() => setCardsRevealed(true));
        }
      };
      rafId = requestAnimationFrame(frame);
    };

    // Wait for the glide to ACTUALLY finish before measuring, or the cards are
    // sized against a header position they'll never rest at. Neither a bare
    // timeout (the transition doesn't necessarily begin on the tick this
    // effect runs) nor `transitionend` (it fired as the glide *started*,
    // once the zoom it interrupts was retargeted) can be trusted, so this
    // asks the element itself: flush styles so the glide has definitely
    // begun, then wait on every transition still running on it — looping,
    // since finishing one can't start another but a retarget can replace
    // one. The timeout is only a backstop, and under reduced motion there's
    // nothing running so it resolves at once.
    const lift = liftRef.current;
    let started = false;
    const start = () => {
      if (started || cancelled) return;
      started = true;
      void run();
    };
    const settle = async () => {
      if (!lift) return;
      lift.getBoundingClientRect();
      for (let i = 0; i < 4; i++) {
        const running = lift.getAnimations().filter((a) => a.playState !== "finished");
        if (running.length === 0) break;
        await Promise.allSettled(running.map((a) => a.finished));
      }
    };
    void settle().then(start);
    const t = window.setTimeout(start, reduced ? 0 : LIFT_STAGE_TIMING.top.ms + ZOOM_MS);
    return () => {
      cancelled = true;
      window.clearTimeout(t);
      cancelAnimationFrame(rafId);
      // don't leave a half-drawn frame behind for the next open
      canvas?.getContext("2d")?.clearRect(0, 0, canvas.width, canvas.height);
    };
  }, [content, stage, cardCount, reduced, rowOwnEntrance, rowGapAbove]);

  useEffect(() => {
    if (!zoomed) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") close();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [zoomed, close]);

  return (
    <div className={className}>
      <div className="mx-auto hidden w-full max-w-[1180px] px-4 md:block">
        {/* a size container, so the screen labels can be sized in desk
            units (`deskUnits`) and scale with the art */}
        {/* `data-covered`: a section is open over it — its lights hold
            still (globals.css), since animating the SVG repaints it on the
            main thread every frame, under a view no one can see it through */}
        <div
          data-desk
          data-covered={openId !== null || undefined}
          className="@container relative w-full"
          style={{ aspectRatio: `${DESK_VIEWBOX.w} / ${DESK_VIEWBOX.h}` }}
        >
          {layers && <Back href={layers.back} />}
          <DeskSvg
            className="absolute inset-0 h-full w-full"
            art={layers?.desk}
            lampOn={lampOn}
            chainPulled={chainPulled}
            pcFans={pcFans}
            printRun={printRun}
            printing={printing}
            reduced={reduced}
            onPrinted={printed}
            chairStill={reduced || openId !== null}
            chairNudge={chairNudge}
          />
          {layers && <Near run={printRun} href={layers.near} printing={printing} reduced={reduced} onDone={printed} />}
          {layers && <Front href={layers.front} chair={layers.chair} still={reduced || openId !== null} nudge={chairNudge} />}
          <button
            type="button"
            aria-label={lampOn ? "Turn lamp off" : "Turn lamp on"}
            aria-pressed={lampOn}
            onClick={toggleLamp}
            onMouseDown={(e) => e.preventDefault()}
            className="absolute cursor-pointer outline-none"
            style={percentBox(LAMP_CHAIN_HIT)}
          />
          <button
            type="button"
            aria-label={pcFans ? "Turn the PC's lights off" : "Turn the PC's lights on"}
            aria-pressed={pcFans}
            onClick={togglePcFans}
            onMouseDown={(e) => e.preventDefault()}
            className="absolute cursor-pointer rounded-full outline-none"
            style={percentBox(PC_BUTTON_HIT)}
          />
          <InLayer off={layers && "near"}>
            <button
              type="button"
              aria-label={printing ? "The 3D printer is printing" : "Print on the 3D printer"}
              aria-disabled={printing}
              onClick={startPrint}
              onMouseDown={(e) => e.preventDefault()}
              className={`absolute rounded-full outline-none ${printing ? "cursor-default" : "cursor-pointer"}`}
              style={percentBox(PRINT_BUTTON_HIT)}
            />
          </InLayer>
          {/* the chair: nothing to press, it just swivels a little as the
              pointer comes onto it */}
          <InLayer off={layers && "front"}>
            <div
              aria-hidden
              onMouseEnter={() => setChairNudge((n) => n + 1)}
              className="absolute"
              style={percentBox(CHAIR_HIT)}
            />
          </InLayer>
          {/* the speaker: hovering it (or tabbing to it) opens its popup,
              which stands above it, clear of the plant's top — flush with
              its left edge, running off to the right (the `[data-speaker]`
              rules in globals.css).
              The popup sits inside this same box, its own padding bridging
              the gap, so moving up into it keeps it open. */}
          <div data-speaker className="absolute z-10" style={percentBox(SPEAKER_RECT)}>
            <button
              type="button"
              aria-label="Music"
              onMouseDown={(e) => e.preventDefault()}
              className="absolute inset-0 outline-none"
            />
            <div
              className="speaker-popup absolute bottom-full left-0"
              style={{
                width: deskUnits(SPEAKER_POPUP_W),
                paddingBottom: deskUnits(SPEAKER_POPUP_GAP),
              }}
            >
              <SpeakerPopup tracks={tracks} />
            </div>
          </div>
          {SCREENS.map((s) => (
            <button
              key={s.id}
              ref={(el) => {
                glassRefs.current[s.id] = el;
              }}
              data-screen={s.id}
              data-shattered={burst?.id === s.id || undefined}
              type="button"
              aria-label={`Open ${SECTIONS[s.id].deskLabel}`}
              onClick={(e) => clickScreen(s, e)}
              // Prevents the browser's default focus-on-click: with the desk
              // sitting inside a `position: sticky` + transformed ancestor,
              // focusing this button made some browsers snap-scroll the page
              // to this element's untransformed layout position — visible as
              // the whole desk "teleporting" the instant it was clicked.
              onMouseDown={(e) => e.preventDefault()}
              className="absolute cursor-pointer outline-none"
              style={percentBox(s.glass)}
            >
              {/* what the screen shows: its section's route over the
                  mosaic, laid in the desk's pixels, which draws apart on
                  hover and retracts into the glass's edges on click (the
                  `[data-screen]` rules in globals.css). The route sits above the mosaic (z 2);
                  `isolate` keeps that z-index inside the glass. */}
              <span
                data-light={s.id}
                className="screen-light absolute inset-0 isolate flex items-center justify-center overflow-hidden"
                style={{ clipPath: glassClip(s.glass) }}
              >
                <ScreenMosaic
                  w={s.glass.w}
                  h={s.glass.h}
                  cell={DESK_PX}
                  seed={MOSAIC_SEED[s.id]}
                  burst={burst?.id === s.id ? burst : null}
                />
                <ScreenLabel
                  route={SECTIONS[s.id].route}
                  style={{
                    fontSize: deskUnits(SCREEN_LABEL_SIZE),
                    letterSpacing: SCREEN_LABEL_TRACKING,
                    // tracking trails the last letter too; the same space up
                    // front keeps the letters themselves centred
                    paddingLeft: SCREEN_LABEL_TRACKING,
                  }}
                />
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className="md:hidden">
        <DeskCardList />
      </div>

      {mounted &&
        createPortal(
          <div
            ref={overlayRef}
            aria-hidden={!zoomed}
            // Once it's closed it's still here, unseen, over the desk. No
            // `pointer-events` of its own can keep the clicks off what's in
            // it: parts of About turn theirs back on. `inert` does.
            inert={!zoomed}
            role="dialog"
            aria-label={content ? SECTIONS[content].deskLabel : undefined}
            // the ground closes the view — unless the section has laid a
            // backdrop over it (Skills' mat), which is no place to miss-click
            onClick={groundCovered ? undefined : close}
            // A section sized to its content (Experience) can run past the
            // bottom of the screen, so the view itself scrolls like a page —
            // no scrollbar drawn. The desk page runs Lenis, which listens for
            // wheel events on the whole window; `data-lenis-prevent` hands
            // this element's scrolling back to the browser, and
            // `overscroll-contain` stops it chaining to the desk behind. It
            // only ever scrolls down: what runs to the screen's edges
            // (About's film) is clipped there, not scrolled to.
            data-lenis-prevent={smoothOverlay ? undefined : true}
            className={`no-scrollbar fixed inset-0 z-50 flex items-center justify-center overflow-x-hidden overflow-y-auto overscroll-contain ${groundCovered ? "" : "cursor-pointer"}`}
            style={{
              backgroundColor: "var(--paper, #000)",
              opacity: zoomed ? 1 : 0,
              pointerEvents: zoomed ? "auto" : "none",
              transition: `opacity ${reduced ? 0 : ZOOM_MS}ms ${ZOOM_EASE}`,
            }}
          >
            <button
              type="button"
              tabIndex={zoomed ? 0 : -1}
              onClick={(e) => {
                e.stopPropagation();
                close();
              }}
              aria-label="Close and return to the desk"
              className="fixed right-4 top-4 z-10 rounded px-2 py-1 font-mono text-xs text-white/60 ring-1 ring-inset ring-white/15 transition-colors hover:text-white"
            >
              esc ✕
            </button>

            {/* the section's backdrop, under the header and the cards — it
                fades in as the header glides up, rather than zooming out of
                the screen with it. `data-backdrop-shown` is the cue for one
                with an entrance of its own (Experience's panorama). */}
            {backdrop && content && (
              <div
                aria-hidden
                data-backdrop-shown={stage === "top"}
                className="pointer-events-none absolute inset-3 sm:inset-6"
                style={{
                  opacity: stage === "top" ? 1 : 0,
                  transition: `opacity ${reduced ? 0 : BACKDROP_FADE_MS}ms ease-out`,
                }}
              >
                <SectionBackdrop id={content} />
              </div>
            )}

            {/* One persistent wrapper — never unmounted — carries the scale
                transition; only its text swaps underneath it. */}
            <div
              ref={liftRef}
              className="flex h-full w-full items-center justify-center"
              style={{
                transform: overlayTransform,
                transformOrigin: overlayOrigin,
                transition: `transform ${transitionMs}ms ${overlayTiming.ease}, transform-origin ${transitionMs}ms ${overlayTiming.ease}`,
              }}
            >
              {/* the section's name, as on its screen, grown to fill
                  the screen — a fresh element, not a scaled copy of the
                  desk SVG, so it stays crisp at any viewport size */}
              {content && (
                <div
                  ref={headerRef}
                  className="px-8 text-center uppercase leading-none"
                  style={{ fontSize: "clamp(2rem, 8vw, 6rem)", color: "var(--ink, #f4f6f8)" }}
                >
                  {/* keyed per opening, so a title that animates itself in
                      plays every time, not just the first */}
                  <SectionTitle key={opens} id={content} />
                </div>
              )}
            </div>

            {/* The section's cards. A sibling of the header wrapper (not a
                child) so they don't inherit its scale/glide transform. Sized
                to exactly fill what's left of the screen once `boxLayout` is
                measured: full width minus equal side margins, and the equal
                gap above (to the header) / below (to the screen's bottom
                edge). They stay invisible until the genie warp (the canvas
                below, drawn from snapshots of these same cards) reaches its
                last frame, then take over at the exact position/size the
                warp settled into. Clicks inside a card don't close the
                overlay — only the ground around them does.

                `data-cards-revealed` is the cue a self-animating section
                waits for: its own CSS entrance only runs once this flips,
                so it plays as the cards appear rather than behind the
                still-zooming overlay. */}
            <div
              ref={cardGridRef}
              aria-hidden={!cardsRevealed}
              data-cards-revealed={cardsRevealed}
              onClick={(e) => {
                if ((e.target as Element).closest("[data-screen-card]")) e.stopPropagation();
              }}
              className="absolute inset-x-[3vw] grid gap-[3vw]"
              style={{
                gridTemplateColumns: `repeat(${Math.max(columns, 1)}, minmax(0, 1fr))`,
                gridAutoRows: rowFitsContent ? "auto" : "minmax(0, 1fr)",
                // absolutely placed between two insets, so a max width plus
                // auto side margins centres the row
                ...(rowMaxWidth && { maxWidth: rowMaxWidth, marginInline: "auto" }),
                pointerEvents: cardsRevealed ? "auto" : "none",
                ...(boxLayout
                  ? rowFitsContent
                    ? // as tall as its content, with the usual gap kept
                      // below it when the view scrolls to the end
                      { top: boxLayout.top, paddingBottom: CARD_V_GAP }
                    : { top: boxLayout.top, height: boxLayout.height }
                  : { top: "60%", height: "30vh", transform: "translateY(-50%)" }),
              }}
            >
              {cards.map((card, i) => (
                <ScreenCard
                  key={`${content}-${card.key}`}
                  ref={(el) => {
                    cardRefs.current[i] = el;
                  }}
                  title={card.title}
                  bare={card.bare}
                  className="relative cursor-auto"
                  style={{ opacity: cardsRevealed ? 1 : 0 }}
                >
                  {card.body}
                </ScreenCard>
              ))}
            </div>
            {/* the genie warp itself — one shared canvas covering the whole
                overlay, drawn from each card's snapshot by the effect above */}
            <canvas
              ref={genieCanvasRef}
              aria-hidden
              className="pointer-events-none absolute inset-0 h-full w-full"
            />
          </div>,
          document.body,
        )}
    </div>
  );
}
