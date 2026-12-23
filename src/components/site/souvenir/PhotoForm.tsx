"use client";

import { useEffect, useRef, useState } from "react";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { MESSAGE_MAX, NAME_MAX, PHOTO } from "@/lib/souvenirs/types";
import { Send } from "./Card";
import Pixels, { PHOTO_INK } from "./Pixels";
import { portrait } from "./portrait";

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
 * The pile's print, bigger: the camera live in it as the portrait it'll make,
 * and where it's signed. The camera's on only until it's taken: the video goes
 * no further than here, and the portrait's all that's sent.
 */
export default function PhotoForm({ busy }: { busy: boolean }) {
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
    <>
      <div className="sv-paper">
        <div className="sv-print">
          <div className="sv-shot">
            <video ref={video} muted playsInline hidden />
            {seen ? (
              <Pixels data={seen} side={PHOTO.side} ink={PHOTO_INK} px={5} />
            ) : (
              <p>{trouble || (state === "off" ? "It turns into pixels, and only those are sent." : "Waiting for the camera")}</p>
            )}
            {count > 0 && <strong>{count}</strong>}
            {state === "taken" && !reduced && <i className="sv-flash" />}
          </div>
          <input ref={name} name="name" aria-label="Your name" placeholder="Your name" maxLength={NAME_MAX} autoComplete="given-name" />
          <input name="message" aria-label="Say something, optional" placeholder="Message (optional)" maxLength={MESSAGE_MAX} autoComplete="off" />
          {state === "taken" && <input type="hidden" name="data" value={seen} />}
        </div>
      </div>
      <div className="sv-acts">
        {state === "taken" ? (
          <>
            <Send busy={busy}>Add it to the stack</Send>
            <button type="button" className="sv-again" onClick={start}>
              Take another
            </button>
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
    </>
  );
}
