"use client";

import { useState } from "react";
import { TENNIS } from "@/lib/site";
import { PixelArt } from "../PixelArt";
import { ShapedText } from "../ShapedText";
import { keepIn } from "../shape";
import { SIZE, ballRows, ballSpans } from "./ballArt";
import { Serve, unlessSelecting } from "./serve";
import type { StoryProps } from ".";

/** the story on a giant tennis ball, between its seams (`ballArt.ts`). It
 *  gives when it's hit, and a small one flies off it */

const ART = ballRows();
/** the first rows are left clear, so the words sit in the middle */
const SIDES = keepIn(ballSpans().map((span, y) => (y < 38 ? null : span)), SIZE);

export function BallStory(props: StoryProps) {
  const [hits, setHits] = useState(0);
  const serve = () => {
    setHits((n) => n + 1);
    props.serve();
  };
  return (
    <div className="wall-story story-ball">
      <div data-home className={`relative ${props.still ? "" : "cursor-pointer"}`} onClick={props.still ? undefined : unlessSelecting(serve)}>
        <div key={hits} className={hits ? "story-ball-hit" : ""}>
          <PixelArt rows={ART} />
          <ShapedText sides={SIDES} w={SIZE} h={SIZE} className="absolute inset-0">
            <p>{TENNIS.story.join(" ")}</p>
          </ShapedText>
        </div>
      </div>
      <Serve {...props} serve={serve} ball={false} words="hit the ball" />
    </div>
  );
}
