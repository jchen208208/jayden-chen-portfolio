"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { PROFILE, SECTION_ORDER, SECTIONS } from "@/lib/site";
import "./big.css";

/** the line set large, kept as words so it only ever breaks between them */
const HEADLINE = ["Computer", "Engineering"];

/** how near (px) the pointer has to come to a letter to move it, and how far
 *  the nearest one rises: a few pixels, so it stirs and never wobbles */
const REACH = 120;
const LIFT = 6;
/** the spring back: just short of critical, one soft overshoot and still */
const STIFF = 170;
const DAMP = 20;

/**
 * The footer's words with the words themselves as the design: the degree set
 * large, its letters rising toward the light as the pointer passes, and the
 * links and the email stacked to its right. Left edge on the sign-off's, right
 * edge under the desk floor's right end.
 */
export default function Big() {
  return (
    <div className="fbig flex flex-col gap-8 lg:flex-row lg:justify-between xl:px-[7px]">
      <About />
      <div className="flex flex-col items-start">
        <p className="text-base leading-6 text-ink-soft">Got a role, a project or a question? Get in touch.</p>
        <Email />
        <nav aria-label="Footer" className="fbig-nav mt-3 text-[1.1875rem] leading-7">
          <ul className="flex flex-wrap gap-x-7">
            {SECTION_ORDER.map((id) => (
              <li key={id}>
                <Link href={SECTIONS[id].route} data-link={id} className="fbig-link" {...SIDES}>
                  {SECTIONS[id].deskLabel}
                </Link>
              </li>
            ))}
          </ul>
          <ul className="mt-1 flex flex-wrap gap-x-7">
            <li>
              <External id="github" href={PROFILE.github}>
                GitHub
              </External>
            </li>
            <li>
              <External id="linkedin" href={PROFILE.linkedin}>
                LinkedIn
              </External>
            </li>
            <li>
              <Link href={PROFILE.resume} data-link="resume" className="fbig-link" {...SIDES}>
                Résumé
              </Link>
            </li>
          </ul>
        </nav>
      </div>
    </div>
  );
}

/** the underline draws in from the side the pointer came in by, and draws
 *  back out the side it leaves by (the keyboard gets it from the left) */
function side(e: PointerEvent<HTMLElement>) {
  const r = e.currentTarget.getBoundingClientRect();
  e.currentTarget.dataset.from = e.clientX > r.left + r.width / 2 ? "right" : "left";
}
const SIDES = { onPointerEnter: side, onPointerLeave: side };

function External({ id, href, children }: { id: string; href: string; children: ReactNode }) {
  return (
    <a href={href} data-link={id} target="_blank" rel="noreferrer" className="fbig-link" {...SIDES}>
      {children}
      <svg viewBox="0 0 10 10" width="10" height="10" aria-hidden className="fbig-arrow">
        <path d="M2 8 8 2M3 2h5v5" fill="none" stroke="currentColor" strokeWidth="1.5" />
      </svg>
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}

/** the address, as a mailto, with a copy button for whoever's mail isn't set up */
function Email() {
  const [said, setSaid] = useState("");
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const copy = async () => {
    let next = "Copied";
    try {
      await navigator.clipboard.writeText(PROFILE.email);
    } catch {
      next = "Failed";
    }
    setSaid(next);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setSaid(""), 1800);
  };

  return (
    <div className="mt-1 flex items-center gap-4">
      <a
        href={`mailto:${PROFILE.email}`}
        data-link="email"
        className="fbig-link fbig-email font-title text-[1.75rem] leading-10 font-semibold"
        {...SIDES}
      >
        {PROFILE.email}
      </a>
      <button type="button" onClick={copy} data-box className="fbig-copy">
        <span aria-hidden>{said || "Copy"}</span>
        <span className="sr-only">Copy email address</span>
      </button>
      <span aria-live="polite" className="sr-only">
        {said === "Copied" ? "Email address copied" : said && "Couldn't copy the address"}
      </span>
    </div>
  );
}

/**
 * Name, degree, school. One span a letter in the degree, each on its own
 * spring toward how near the pointer is; one frame loop for the lot, which
 * stops once they've all come to rest. Reduced motion keeps the colour and
 * drops the travel.
 */
function About() {
  const line = useRef<HTMLSpanElement>(null);
  const area = useRef<HTMLDivElement>(null);
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    const el = line.current;
    const zone = area.current?.closest<HTMLElement>(".fbig");
    if (!el || !zone) return;
    const letters = [...el.querySelectorAll<HTMLElement>(".fbig-letter")].map((node) => ({
      node,
      at: 0,
      speed: 0,
      to: 0,
    }));

    let raf = 0;
    let then = 0;
    const frame = (now: number) => {
      // a long gap (a background tab) is taken as one short step
      const dt = Math.min((now - then) / 1000, 1 / 30);
      then = now;
      let moving = false;
      for (const l of letters) {
        l.speed += (STIFF * (l.to - l.at) - DAMP * l.speed) * dt;
        l.at += l.speed * dt;
        if (Math.abs(l.to - l.at) < 0.002 && Math.abs(l.speed) < 0.02) {
          l.at = l.to;
          l.speed = 0;
        } else moving = true;
        l.node.style.transform = reduced || !l.at ? "" : `translate3d(0, ${(-LIFT * l.at).toFixed(2)}px, 0)`;
        l.node.style.setProperty("--near", Math.min(1, Math.max(0, l.at)).toFixed(3));
      }
      raf = moving ? requestAnimationFrame(frame) : 0;
    };
    const wake = () => {
      if (raf) return;
      then = performance.now();
      raf = requestAnimationFrame(frame);
    };

    const move = (e: globalThis.PointerEvent) => {
      const r = el.getBoundingClientRect();
      for (const l of letters) {
        // measured from where the letter rests, which a transform leaves be
        const dx = e.clientX - r.left - (l.node.offsetLeft - el.offsetLeft + l.node.offsetWidth / 2);
        const dy = e.clientY - r.top - r.height / 2;
        const t = Math.max(0, 1 - Math.hypot(dx, dy) / REACH);
        l.to = t * t * (3 - 2 * t);
      }
      wake();
    };
    const rest = () => {
      for (const l of letters) l.to = 0;
      wake();
    };
    // a finger lifted leaves no pointer behind to hold the letters up
    const up = (e: globalThis.PointerEvent) => {
      if (e.pointerType !== "mouse") rest();
    };
    zone.addEventListener("pointermove", move);
    zone.addEventListener("pointerdown", move);
    zone.addEventListener("pointerup", up);
    zone.addEventListener("pointercancel", up);
    zone.addEventListener("pointerleave", rest);
    return () => {
      cancelAnimationFrame(raf);
      zone.removeEventListener("pointermove", move);
      zone.removeEventListener("pointerdown", move);
      zone.removeEventListener("pointerup", up);
      zone.removeEventListener("pointercancel", up);
      zone.removeEventListener("pointerleave", rest);
      for (const l of letters) l.node.removeAttribute("style");
    };
  }, [reduced]);

  return (
    <div ref={area}>
      <p className="font-title text-lg leading-6 font-semibold text-[var(--glow)]">{PROFILE.name}</p>
      <p className="mt-1">
        <span
          ref={line}
          aria-hidden
          data-box
          className="font-title block w-fit text-4xl leading-[1.15] font-semibold text-ink sm:text-[3.375rem]"
        >
          {HEADLINE.map((word, i) => (
            <span key={word}>
              {i > 0 && " "}
              <span className="whitespace-nowrap">
                {[...word].map((c, j) => (
                  <span key={j} className="fbig-letter">
                    {c}
                  </span>
                ))}
              </span>
            </span>
          ))}
        </span>
        <span className="sr-only">{PROFILE.program}</span>{" "}
        <span className="block text-xl leading-7 text-ink-soft">at the {PROFILE.school}</span>
      </p>
    </div>
  );
}
