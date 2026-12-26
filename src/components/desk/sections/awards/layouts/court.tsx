"use client";

import { TENNIS } from "@/lib/site";
import { PixelArt } from "../PixelArt";
import { ShapedText } from "../ShapedText";
import { keepIn } from "../shape";
import { BOX, COURT_FILL, W, boxSpans, courtRows } from "./courtArt";
import { Serve } from "./serve";
import type { StoryProps } from ".";

/** the story on a court, half in each of its far service boxes
 *  (`courtArt.ts`), with the awards on this side of the net. The ball waits
 *  behind the far baseline's service line */

const ART = courtRows();
const LEFT = keepIn(boxSpans("left"), BOX.w);
const RIGHT = keepIn(boxSpans("right"), BOX.w);
const px = (v: number) => `calc(${v} * var(--px))`;

export function CourtStory(props: StoryProps) {
  const [a, b, c, d] = TENNIS.story;
  return (
    <div className="wall-story story-court">
      <PixelArt rows={ART} fill={COURT_FILL} className="story-court-art" />
      <Serve {...props} words="serve" className="story-court-serve" />
      <div className="absolute" style={{ top: px(BOX.top), left: px(W / 2 - BOX.w) }}>
        <ShapedText sides={LEFT} w={BOX.w} h={BOX.h}>
          <p>
            {a} {b}
          </p>
        </ShapedText>
      </div>
      <div className="absolute" style={{ top: px(BOX.top), left: px(W / 2) }}>
        <ShapedText sides={RIGHT} w={BOX.w} h={BOX.h}>
          <p>
            {c} {d}
          </p>
        </ShapedText>
      </div>
    </div>
  );
}
