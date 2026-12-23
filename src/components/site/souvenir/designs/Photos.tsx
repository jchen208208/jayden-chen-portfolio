"use client";

import { useEffect, useRef, useState } from "react";
import { PHOTO } from "@/lib/souvenirs/types";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { Fields } from "../Card";
import Frame, { type DesignSpec, type ShowProps } from "../Frame";
import Pixels, { PHOTO_INK } from "../Pixels";
import Spots, { PX, STAGE, Who } from "../Spots";
import { portrait } from "./portrait";

/** a print, px, and how far down the string each hangs */
const PRINT = { w: 92, h: 114 } as const;
const PITCH = 105;
const HANGS = [12, 18, 18, 12];
const DONE = 1500;

/** the string: it dips a pixel at a time towards the middle */
const STRING = (() => {
  let d = "";
  let from = 0;
  const y = (x: number) => Math.round(3 + 5 * (1 - ((x - STAGE.w / 2) / (STAGE.w / 2)) ** 2));
  for (let x = 1; x <= STAGE.w; x++)
    if (x === STAGE.w || y(x) !== y(from)) {
      d += `M${from} ${y(from)}h${x - from}v1h-${x - from}z`;
      from = x;
    }
  return d;
})();

/**
 * Prints from a photo booth, pegged along a string: everyone who's sat in it,
 * in the one light. A new one's pegged up at the front, still developing.
 */
function Show({ items, fresh, played, reduced }: ShowProps) {
  const done = useRef(played);
  useEffect(() => {
    done.current = played;
  });
  useEffect(() => {
    if (!fresh) return;
    const end = window.setTimeout(() => done.current(), reduced ? 0 : DONE);
    return () => window.clearTimeout(end);
  }, [fresh, reduced]);
  const at = (i: number) => ({ x: 2 + i * PITCH, y: HANGS[i] });
  return (
    <>
      <svg aria-hidden className="sv-string" viewBox={`0 0 ${STAGE.w} 12`} width={STAGE.w * PX} height={12 * PX} shapeRendering="crispEdges">
        <path d={STRING} />
      </svg>
      {items.map((s, i) => (
        <div key={s.id} aria-hidden className="sv-print" data-fresh={s.id === fresh || undefined} style={{ left: at(i).x, top: at(i).y }}>
          <i className="sv-peg" />
          <span className="sv-shot">
            <Pixels data={s.data} side={PHOTO.side} ink={PHOTO_INK} px={PX} />
          </span>
          <b>{s.name}</b>
        </div>
      ))}
      <Spots
        marked={false}
        spots={items.map((s, i) => ({ id: s.id, x: at(i).x / PX, y: at(i).y / PX, w: PRINT.w / PX, h: PRINT.h / PX, label: <Who of={s} /> }))}
      />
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

/** how often (ms) the booth's picture's redrawn, and between counts */
const LOOK = 80;
const COUNT = 700;

/** the camera, live as the portrait it'll make. It's on only while this is:
 *  the video goes no further than here, and the portrait's all that's sent */
function Form({ busy }: { busy: boolean }) {
  const reduced = usePrefersReducedMotion();
  const [state, setState] = useState<"off" | "asking" | "live" | "taken">("off");
  const [trouble, setTrouble] = useState("");
  const [data, setData] = useState("");
  const [count, setCount] = useState(0);
  const video = useRef<HTMLVideoElement>(null);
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
    setData("");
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
    const look = window.setInterval(() => setData((was) => portrait(video.current!) ?? was), LOOK);
    return () => window.clearInterval(look);
  }, [state]);

  // 3, 2, 1
  useEffect(() => {
    if (!count) return;
    const next = window.setTimeout(() => {
      if (count > 1) return setCount(count - 1);
      const shot = portrait(video.current!);
      stop();
      setCount(0);
      if (shot) setData(shot);
      setState("taken");
    }, COUNT);
    return () => window.clearTimeout(next);
  }, [count]);

  return (
    <div className="sv-booth">
      <div className="sv-view" data-state={state}>
        <video ref={video} muted playsInline hidden />
        {data && <Pixels data={data} side={PHOTO.side} ink={PHOTO_INK} px={6} />}
        {!data && <p>{trouble || (state === "asking" ? "Waiting for the camera" : "Only the pixels are sent, never the photo.")}</p>}
        {count > 0 && <strong>{count}</strong>}
        {state === "taken" && !reduced && <i className="sv-flash" />}
      </div>
      {state === "live" || state === "asking" ? (
        <button type="button" className="sv-send pixel-corners" disabled={state === "asking" || count > 0} onClick={() => setCount(3)}>
          Take it
        </button>
      ) : (
        <button type="button" className="sv-send pixel-corners" onClick={start} data-first={state === "off" ? "" : undefined} data-quiet={state === "taken" || undefined}>
          {state === "taken" ? "Take another" : "Turn the camera on"}
        </button>
      )}
      {state === "taken" && (
        <>
          <input type="hidden" name="data" value={data} />
          <Fields send="Pin it up" busy={busy} />
        </>
      )}
    </div>
  );
}

const SPEC: DesignSpec = { kind: "photo", leave: "Take a photo", per: HANGS.length, Show, Form };
export default function Photos() {
  return <Frame {...SPEC} />;
}
