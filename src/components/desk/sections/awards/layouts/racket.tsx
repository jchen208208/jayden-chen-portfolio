"use client";

import { TENNIS } from "@/lib/site";
import { PixelArt } from "../PixelArt";
import { ShapedText } from "../ShapedText";
import { keepIn } from "../shape";
import { W, racketRows, racketSpans } from "./racketArt";
import { Serve, unlessSelecting } from "./serve";
import type { StoryProps } from ".";

/** the story in the head of a big racket (`racketArt.ts`). The ball it hits
 *  waits on the shelf beside it, in the twelfth place */

const ART = racketRows();
/** the first rows are left clear, so the words sit in the middle */
const SPANS = racketSpans().map((span, y) => (y < 44 ? null : span));
const SIDES = keepIn(SPANS, W);

export function RacketStory(props: StoryProps) {
  return (
    <>
      <div className={`wall-story story-racket ${props.still ? "" : "cursor-pointer"}`} onClick={props.still ? undefined : unlessSelecting(props.serve)}>
        <PixelArt rows={ART} />
        <ShapedText sides={SIDES} w={W} h={SPANS.length} className="absolute inset-x-0 top-0">
          <p>{TENNIS.story.join(" ")}</p>
        </ShapedText>
      </div>
      <div className="wall-spare">
        <div className="wall-spare-room">
          <Serve {...props} words="serve" />
        </div>
        <span aria-hidden className="shelf-board" />
        <span aria-hidden className="shelf-brackets" />
      </div>
    </>
  );
}
