"use client";

import { getImageProps } from "next/image";
import { useEffect, useRef } from "react";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { ROLL } from "@/lib/site";

/**
 * About's photos trailing the pointer through the open space above the roll
 * of film: each time the pointer has moved far enough, the next photo off the
 * roll (`ROLL`) pops up where the last one did and glides to where the
 * pointer is now, on top of the ones before, then fades away — so a quick
 * sweep leaves a short, overlapping run of photos behind it, and stopping
 * lets them all go.
 *
 * It's a layer the caller sizes and places (`className`) — About runs it the
 * screen's full width, from the top of the screen down to the film's top
 * edge. A photo always sits whole above the film's edge (it's lifted clear
 * if the pointer is nearer than that), and none ever comes over the
 * section's title or its intro (anything marked `data-trail-avoid`): where
 * one would, the pointer leaves none until it's clear again. The pointer's
 * watched on the window, since the layer lets every click through to what's
 * under it and over it. Only for a mouse (or pen) — there's
 * no pointer to follow on a touch screen — and not at all under reduced
 * motion.
 */

/** a photo's width on screen, in px */
const PHOTO_W = 120;
/** how far (px) the pointer moves before the next photo comes */
const STEP = 60;
/** a photo glides in from the last one only if that's no farther than this
 *  (px) — after a gap round the text it just pops up where the pointer is */
const GLIDE_REACH = STEP * 3;
/** the room (px) a photo keeps from the text it avoids, and from the film */
const AVOID_PAD = 14;
const FILM_GAP = 10;
/** a photo's whole life on screen (ms): popping up and gliding over… */
const LIFE = 1100;
/** …the glide's share of that, and the share it's held before fading */
const GLIDE = 0.32;
const HOLD = 0.58;

const PHOTOS = ROLL.flatMap(({ image }) => {
  if (!image) return [];
  const { props } = getImageProps({ src: image, alt: "", sizes: `${PHOTO_W}px` });
  return [{ ...props, height: Math.round((PHOTO_W * image.height) / image.width) }];
});

export function PhotoTrail({ className = "" }: { className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    const layer = ref.current;
    if (!layer || reduced) return;
    const photos = [...layer.querySelectorAll<HTMLImageElement>("img")];
    let next = 0;
    let z = 0;
    // where the pointer was last weighed, and where the last photo went
    let last: { x: number; y: number } | null = null;
    let shown: { x: number; y: number } | null = null;

    /** whether a `w` × `h` photo centred on `c` (screen px) would come over
     *  any of the text it keeps clear of */
    const overText = (c: { x: number; y: number }, w: number, h: number) => {
      for (const el of document.querySelectorAll("[data-trail-avoid]")) {
        const t = el.getBoundingClientRect();
        if (!t.width || !t.height) continue;
        if (
          c.x + w / 2 > t.left - AVOID_PAD &&
          c.x - w / 2 < t.right + AVOID_PAD &&
          c.y + h / 2 > t.top - AVOID_PAD &&
          c.y - h / 2 < t.bottom + AVOID_PAD
        ) {
          return true;
        }
      }
      return false;
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const r = layer.getBoundingClientRect();
      const p = { x: e.clientX - r.left, y: e.clientY - r.top };
      if (p.x < 0 || p.y < 0 || p.x > r.width || p.y > r.height) {
        last = null;
        shown = null;
        return;
      }
      if (!last) {
        last = p;
        return;
      }
      if (Math.hypot(p.x - last.x, p.y - last.y) < STEP) return;
      last = p;
      const img = photos[next];
      const h = img.height;
      // whole above the film: lifted clear of its edge if need be
      const at = { x: p.x, y: Math.min(p.y, r.height - FILM_GAP - h / 2) };
      if (overText({ x: r.left + at.x, y: r.top + at.y }, PHOTO_W, h)) return;
      next = (next + 1) % photos.length;
      const from = shown && Math.hypot(at.x - shown.x, at.y - shown.y) <= GLIDE_REACH ? shown : at;
      shown = at;
      const place = (q: { x: number; y: number }, scale: number) =>
        `translate(${Math.round(q.x - PHOTO_W / 2)}px, ${Math.round(q.y - h / 2)}px) scale(${scale})`;
      img.style.zIndex = String(++z);
      img.getAnimations().forEach((a) => a.cancel());
      img.animate(
        [
          { opacity: 1, transform: place(from, 0.86), easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
          { opacity: 1, transform: place(at, 1), offset: GLIDE },
          { opacity: 1, transform: place(at, 1), offset: HOLD, easing: "ease-in" },
          { opacity: 0, transform: place(at, 0.9) },
        ],
        { duration: LIFE, fill: "forwards" },
      );
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [reduced]);

  return (
    <div ref={ref} aria-hidden className={`pointer-events-none overflow-hidden ${className}`}>
      {!reduced &&
        PHOTOS.map(({ height, ...props }) => (
          // eslint-disable-next-line @next/next/no-img-element -- `getImageProps` already sized and optimised it
          <img
            key={props.src}
            {...props}
            alt=""
            width={PHOTO_W}
            height={height}
            // the layer reaches far above the screen, so a lazy load might
            // never come; the section only mounts once it's opened anyway
            loading="eager"
            decoding="async"
            className="absolute top-0 left-0 rounded-[3px] object-cover opacity-0 will-change-transform"
            style={{ width: PHOTO_W, height }}
          />
        ))}
    </div>
  );
}
