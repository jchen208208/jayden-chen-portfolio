"use client";

import { useLayoutEffect, useRef, useState, type ComponentProps, type CSSProperties } from "react";
import { lengthOf, MESSAGE_MAX, NAME_MAX, type Draft } from "@/lib/souvenirs/types";
import { Send } from "./Card";
import { dayOf } from "./when";

/** the writing's size, in the note's own units (`--u`): the biggest, the
 *  least before a long word's broken to fit, and the least there is */
const SIZE = { most: 27, whole: 16, least: 9 } as const;

/** writing as big as the note has room for, whatever it says; measured again
 *  once its face has loaded */
function useFit<T extends HTMLElement>(writing: string) {
  const ref = useRef<T>(null);
  useLayoutEffect(() => {
    const el = ref.current!;
    const fits = () => el.scrollHeight <= el.clientHeight && el.scrollWidth <= el.clientWidth;
    const fit = () => {
      for (const [wrap, least] of [["normal", SIZE.whole], ["anywhere", SIZE.least]] as const) {
        el.style.overflowWrap = wrap;
        for (let size: number = SIZE.most; size >= least; size -= 0.5) {
          el.style.setProperty("--size", String(size));
          if (fits()) return;
        }
      }
    };
    fit();
    let gone = false;
    const { fontWeight, fontFamily } = getComputedStyle(el);
    void document.fonts.load(`${fontWeight} 20px ${fontFamily}`, writing).then(
      () => gone || fit(),
      () => {},
    );
    return () => {
      gone = true;
    };
  }, [writing]);
  return ref;
}

/** a name's as big as the rest, unless it's long: then it's all still there */
export const nameSize = (name: string) => ({ "--name": Math.min(15, 215 / lengthOf(name)) }) as CSSProperties;

/** a sticky note, as it was written */
export default function Note({ of: s, className = "", ...rest }: { of: Draft & { at?: string } } & ComponentProps<"div">) {
  const said = useFit<HTMLParagraphElement>(s.message);
  return (
    <div aria-hidden className={`sv-note ${className}`} {...rest}>
      {s.at && <time>{dayOf(new Date(s.at))}</time>}
      <p ref={said}>{s.message}</p>
      <b style={nameSize(s.name)}>{s.name}</b>
    </div>
  );
}

const ASK = "Write something";

/** the same note, bigger, to write on: it comes out as it looks here */
export function NoteForm({ busy }: { busy: boolean }) {
  const [text, setText] = useState("");
  const [today] = useState(() => dayOf(new Date()));
  const said = useFit<HTMLTextAreaElement>(text || ASK);
  const name = useRef<HTMLInputElement>(null);
  return (
    <>
      <div className="sv-paper">
      <div className="sv-note">
        <time>{today}</time>
        <textarea
          ref={said}
          name="message"
          aria-label="Your note"
          placeholder={ASK}
          maxLength={MESSAGE_MAX}
          enterKeyHint="next"
          data-first=""
          value={text}
          onChange={(e) => setText(e.target.value)}
          // it's kept as one paragraph, so that's how it's written
          onKeyDown={(e) => {
            if (e.key !== "Enter" || e.nativeEvent.isComposing) return;
            e.preventDefault();
            name.current?.focus();
          }}
        />
        <input ref={name} name="name" aria-label="Your name" placeholder="Your name" maxLength={NAME_MAX} autoComplete="given-name" />
      </div>
      </div>
      <div className="sv-acts">
        <Send busy={busy}>Add it to the stack</Send>
      </div>
    </>
  );
}
