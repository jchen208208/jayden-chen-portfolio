"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { DESK_FILL } from "@/components/desk/pixel/palette";
import type { Stroke } from "@/components/desk/sections/pixelArt";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { MESSAGE_MAX, NAME_MAX, PHOTO, type Souvenir } from "@/lib/souvenirs/types";
import { Send } from "../Card";
import Frame, { type DesignSpec, type ShowProps } from "../Frame";
import Pixels, { PHOTO_INK } from "../Pixels";
import { Label, PX, Who } from "../Spots";
import { dayOf } from "../when";
import { CAMERA, LEAN, PILES, PRINT, ROUND } from "./cameraArt";
import { portrait } from "./portrait";

/** where the camera is across the spot, px, and the pile, with room between
 *  them for the one being turned */
const CAMERA_X = 50;
const PILE = { x: 298, y: 0 } as const;
/** how long (ms) a new one takes out of the camera, over to the pile, and to
 *  develop: the two animations in souvenir.css */
const DONE = 2600;

const Art = ({ paths, w, h, className, style }: { paths: Stroke[]; w: number; h: number; className?: string; style?: CSSProperties }) => (
  <svg aria-hidden viewBox={`0 0 ${w} ${h}`} width={w * PX} height={h * PX} shapeRendering="crispEdges" className={className} style={style}>
    {paths.map(({ letter, d }) => (
      <path key={letter} d={d} fill={DESK_FILL[letter]} />
    ))}
  </svg>
);

/** one off the pile; none, and it's a blank one */
function Print({ of: s, fresh, turning, onDone }: { of?: Souvenir; fresh?: boolean; turning?: "next" | "back"; onDone?: () => void }) {
  return (
    <div
      aria-hidden
      className="sv-print"
      data-fresh={fresh || undefined}
      data-turning={turning}
      onAnimationEnd={onDone}
      style={
        {
          left: PILE.x,
          top: PILE.y,
          "--lean": `${LEAN}deg`,
          "--slot-x": `${CAMERA_X + CAMERA.slot.x * PX - PILE.x - (PRINT.w * PX) / 2}px`,
          "--slot-y": `${CAMERA.slot.y * PX - PILE.y}px`,
        } as CSSProperties
      }
    >
      <span className="sv-shot">{s && <Pixels data={s.data} side={PHOTO.side} ink={PHOTO_INK} px={PX} />}</span>
      <b>{s ? s.name : "Be the first"}</b>
      {s && <time>{dayOf(new Date(s.at))}</time>}
    </div>
  );
}

/**
 * An instant camera, and a pile of what's been taken with it: everyone in
 * the one light, the newest on top. Pressing the pile puts the top one to
 * the bottom. A new one comes out of the camera and lands on it, still
 * developing.
 */
function Show({ items, fresh, played, reduced, leave }: ShowProps) {
  const total = items.length;
  const [top, setTop] = useState(0);
  /** the one that was on top, as it's swapped for the one that is */
  const [turn, setTurn] = useState<{ was: Souvenir; by: 1 | -1; id: number } | null>(null);
  const [told, setTold] = useState(false);
  // a new one goes on top, wherever the pile had got to
  const [last, setLast] = useState(fresh);
  if (last !== fresh) {
    setLast(fresh);
    if (fresh) {
      setTop(0);
      setTurn(null);
    }
  }
  const done = useRef(played);
  useEffect(() => {
    done.current = played;
  });
  useEffect(() => {
    if (!fresh) return;
    const end = window.setTimeout(() => done.current(), reduced ? 0 : DONE);
    return () => window.clearTimeout(end);
  }, [fresh, reduced]);

  const at = Math.min(top, Math.max(0, total - 1));
  const now: Souvenir | undefined = items[at];
  const flip = (by: 1 | -1) => {
    if (total < 2) return;
    if (fresh) played();
    if (!reduced) setTurn({ was: now, by, id: (turn?.id ?? 0) + 1 });
    setTop((at + by + total) % total);
  };

  // the one that's moving, and the one it's over
  const landing = fresh !== null && now?.id === fresh;
  const moving = landing ? now : turn && (turn.by > 0 ? turn.was : now);
  const still = landing ? items[1] : turn && turn.by < 0 ? turn.was : now;
  const spot = { x: PILE.x / PX, y: PILE.y / PX, w: PRINT.w, h: PRINT.h };
  return (
    <>
      <button type="button" tabIndex={-1} aria-hidden className="sv-cam" style={{ left: CAMERA_X }} onClick={leave}>
        <Art paths={CAMERA.paths} w={CAMERA.w} h={CAMERA.h} />
        <Art paths={CAMERA.on} w={CAMERA.w} h={CAMERA.h} className="sv-cam-on" />
      </button>
      <Art
        paths={PILES[Math.max(0, Math.min(PILES.length, total) - 1)]}
        w={PRINT.w + ROUND * 2}
        h={PRINT.h + ROUND * 2}
        className="sv-pile"
        style={{ left: PILE.x - ROUND * PX, top: PILE.y - ROUND * PX }}
      />
      <button
        type="button"
        className="sv-flip"
        aria-label={now ? `Photo ${at + 1} of ${total}, ${now.name}${total > 1 ? ": next" : ""}` : "Take the first photo"}
        aria-describedby={told && now ? "sv-label" : undefined}
        style={{ left: PILE.x, top: PILE.y, width: PRINT.w * PX, height: PRINT.h * PX }}
        onPointerEnter={(e) => e.pointerType === "mouse" && setTold(true)}
        onPointerLeave={(e) => e.pointerType === "mouse" && setTold(false)}
        onFocus={(e) => e.target.matches(":focus-visible") && setTold(true)}
        onBlur={() => setTold(false)}
        onClick={() => {
          if (!now) return leave();
          setTold(true);
          flip(1);
        }}
        onKeyDown={(e) => {
          const by = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
          if (!by) return;
          e.preventDefault();
          flip(by);
        }}
      />
      {(still || !now) && <Print of={still} />}
      {moving && (
        <Print
          key={landing ? moving.id : turn!.id}
          of={moving}
          fresh={landing}
          turning={landing ? undefined : turn!.by > 0 ? "next" : "back"}
          onDone={landing ? undefined : () => setTurn(null)}
        />
      )}
      {total > 1 && (
        <span className="sv-pages sv-count" style={{ left: PILE.x + (PRINT.w * PX) / 2 }}>
          <button type="button" aria-label="Photo before" onClick={() => flip(-1)}>
            ‹
          </button>
          {at + 1}/{total}
          <button type="button" aria-label="Next photo" onClick={() => flip(1)}>
            ›
          </button>
        </span>
      )}
      {told && now && (
        <Label key={now.id} about={spot}>
          <Who of={now} />
        </Label>
      )}
    </>
  );
}

/** why there's no picture, in words */
const troubleWith = (e: unknown) => {
  const name = e instanceof Error ? e.name : "";
  if (name === "NotAllowedError") return "The camera's blocked. Allow it for this page and try again.";
  if (name === "NotFoundError") return "No camera found.";
  if (name === "NotReadableError") return "Something else is using the camera.";
  return "The camera didn't start.";
};

/** how often (ms) the picture's redrawn, and between counts */
const LOOK = 80;
const COUNT = 700;

/**
 * A print, as it's taken: the camera live in it as the portrait it'll make,
 * then somewhere to sign it. The camera's on only until it's taken: the
 * video goes no further than here, and the portrait's all that's sent.
 */
function Form({ busy }: { busy: boolean }) {
  const [state, setState] = useState<"off" | "asking" | "live" | "taken">("off");
  const [trouble, setTrouble] = useState("");
  const [seen, setSeen] = useState("");
  const [count, setCount] = useState(0);
  const reduced = usePrefersReducedMotion();
  const video = useRef<HTMLVideoElement>(null);
  const name = useRef<HTMLInputElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const gone = useRef(false);

  const stop = () => {
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
  };
  useEffect(() => {
    gone.current = false;
    return () => {
      gone.current = true;
      stop();
    };
  }, []);

  const start = async () => {
    setTrouble("");
    setSeen("");
    setCount(0);
    setState("asking");
    try {
      // there's none at all on a page that isn't https
      if (!navigator.mediaDevices) throw new Error();
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } } });
      // closed while it was asking
      if (gone.current) return s.getTracks().forEach((t) => t.stop());
      stream.current = s;
      video.current!.srcObject = s;
      await video.current!.play();
      setState("live");
    } catch (e) {
      stop();
      if (gone.current) return;
      setTrouble(troubleWith(e));
      setState("off");
    }
  };

  useEffect(() => {
    if (state !== "live") return;
    const look = window.setInterval(() => setSeen((was) => portrait(video.current!) ?? was), LOOK);
    return () => window.clearInterval(look);
  }, [state]);

  // 3, 2, 1
  useEffect(() => {
    if (!count) return;
    const next = window.setTimeout(() => {
      setCount(count - 1);
      const shot = count === 1 && portrait(video.current!);
      if (!shot) return;
      stop();
      setSeen(shot);
      setState("taken");
    }, COUNT);
    return () => window.clearTimeout(next);
  }, [count]);
  useEffect(() => {
    if (state === "taken") name.current?.focus();
  }, [state]);

  const waiting = state === "asking" || count > 0;
  return (
    <div className="sv-write">
      <div className="sv-view">
        <video ref={video} muted playsInline hidden />
        {seen ? (
          <Pixels data={seen} side={PHOTO.side} ink={PHOTO_INK} px={6} />
        ) : (
          <p>{trouble || (state === "off" ? "It turns into pixels, and only those are sent." : "Waiting for the camera")}</p>
        )}
        {count > 0 && <strong>{count}</strong>}
        {state === "taken" && !reduced && <i className="sv-flash" />}
      </div>
      {state === "taken" ? (
        <>
          <input type="hidden" name="data" value={seen} />
          <input ref={name} name="name" aria-label="Your name" placeholder="Your name" maxLength={NAME_MAX} autoComplete="given-name" />
          <input name="message" aria-label="Say something, optional" placeholder="Say something (optional)" maxLength={MESSAGE_MAX} autoComplete="off" />
          <div className="sv-acts">
            <Send busy={busy}>Add it to the stack</Send>
            <button type="button" className="sv-again" onClick={start}>
              Take another
            </button>
          </div>
        </>
      ) : (
        <button
          type="button"
          data-first=""
          className="sv-send pixel-corners"
          aria-disabled={waiting}
          onClick={() => {
            if (waiting) return;
            if (state === "live") setCount(3);
            else void start();
          }}
        >
          {state === "off" ? "Turn the camera on" : "Take it"}
        </button>
      )}
    </div>
  );
}

const SPEC: DesignSpec = { kind: "photo", leave: "Take a photo", Show, Form };
export default function Photos() {
  return <Frame {...SPEC} />;
}
