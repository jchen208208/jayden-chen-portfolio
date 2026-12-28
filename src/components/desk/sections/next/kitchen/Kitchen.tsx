"use client";

import { useCallback, useRef, type CSSProperties } from "react";
import { KITCHEN } from "@/lib/site";
import { PAGE } from "../../awards/layouts/planner";
import { underline } from "../../awards/doodles";
import { Drawn, px } from "../../awards/Drawn";
import { Ink } from "../../hand/Ink";
import { written } from "../../hand/letters";
import { Writing, wordsIn } from "../../hand/Writing";
import { Scene } from "../chain/Scene";
import { Print } from "../Print";
import { CUT_OUT } from "./foodArt";
import { ring, tape, tick, tickBox, wisps } from "./marks";
import { Book, Mark, Page, WeekPage } from "./Notebook";
import { FIRST, LIST, RECIPES } from "./notes";
import { FOOD, STEAM, turning, type Turning } from "./turning";

/**
 * The kitchen, on the notebook's next page: my week turns over, and there's what to buy, with
 * pictures of it stuck in as each is ticked off, and the recipe it's for, whose
 * buns rise and brown on the page as its steps are gone through (`turning.ts`).
 * The tabs along the top turn to the other recipes.
 *
 * Everything's placed in art pixels from the top left of its page, and what's
 * written is on the page's own lines.
 */

/** from one line on the page to the next, and the first of them */
const [LINE, FIRST_LINE] = [17, 40];
/** the top of some writing `size` tall that's on line `n` */
const on = (n: number, size: number) => px(FIRST_LINE + n * LINE - size * 0.79);
const at = (x: number, y: number, w: number, h: number): CSSProperties => ({ left: px(x), top: px(y), width: px(w), height: px(h) });

/** the list: how big it's written, how many lines each has to itself, and where
 *  each one's picture goes */
const ITEM = 21;
const EACH = 3;
const STUCK = [
  [125, 8],
  [147, 85],
  [118, 129],
  [164, 183],
] as const;

function ListPage({ part, hidden }: { part: string; hidden?: boolean }) {
  return (
    <Page side="left" part={part} hidden={hidden}>
      <h4 className="planner-title hand">
        {KITCHEN.list.title}
        <Ink drawing={TITLE_LINE} w={36} h={4} seed={6} className="planner-line" />
      </h4>
      <ul className="hand">
        {LIST.map((item, n) => (
          <li key={item} data-item={n}>
            <span className="notes-item" style={{ top: on(1 + n * EACH, ITEM), left: px(22), fontSize: px(ITEM) }}>
              <Writing words={wordsIn(item)} seed={n + 40} />
            </span>
            <Mark drawing={tickBox} w={12} h={12} seed={n + 5} className="notes-box" style={at(0, FIRST_LINE + (1 + n * EACH) * LINE - 13, 12, 12)} />
            <Mark drawing={tick} w={18} h={16} seed={n + 9} className="notes-tick" style={at(0.5, FIRST_LINE + (1 + n * EACH) * LINE - 18, 18, 16)} />
            {CUT_OUT[item] && <Drawn art={CUT_OUT[item]} className="notes-cut" style={{ left: px(STUCK[n][0]), top: px(STUCK[n][1]) }} />}
          </li>
        ))}
      </ul>
    </Page>
  );
}

/** the recipe: how big it's written, and where its photo and what's stuck in go */
const [NEEDS, STEP] = [12.6, 14.6];
const PHOTO = { x: 108, y: 97, w: 104, h: 78 };
const BESIDE = { middle: 52, foot: 172 };

function RecipePage({ n, onTab }: { n: number; onTab: (n: number) => void }) {
  const { slug, label, image, needs, steps, food } = RECIPES[n];
  const cut = CUT_OUT[food];
  return (
    <Page side="right" part={`recipe-${n}`}>
      <div className="notes-tabs hand">
        {RECIPES.map((recipe, k) => (
          <button key={recipe.slug} type="button" data-tab={k} aria-pressed={k === n} onClick={() => onTab(k)}>
            {recipe.label}
          </button>
        ))}
      </div>
      <h4 className="planner-title hand">
        {label}
        <Ink drawing={LINES[n]} w={written(label) * 18} h={4} seed={n + 8} className="planner-line" />
      </h4>
      <p className="notes-needs hand" style={{ top: on(0, NEEDS), fontSize: px(NEEDS) }}>
        <Writing words={wordsIn(needs)} seed={n + 3} />
      </p>
      <ol className="hand">
        {steps.map((step, k) => (
          <li key={k} data-step={k} className="notes-step" style={{ top: on(k + 1, STEP), fontSize: px(STEP) }}>
            <Mark drawing={ring} w={13} h={13} seed={k + 4} className="notes-ring" />
            <span className="notes-number">{k + 1}</span>
            <span className="notes-words">
              <Writing words={wordsIn(step).map((word) => ({ ...word, heavy: true }))} seed={n * 7 + k} />
            </span>
          </li>
        ))}
      </ol>
      {cut && <Drawn art={cut} className="notes-cut" style={{ left: px(Math.round(BESIDE.middle - cut.w / 2)), top: px(BESIDE.foot - cut.h) }} />}
      <div data-photo className="notes-photo" style={at(PHOTO.x, PHOTO.y, PHOTO.w, PHOTO.h)}>
        <Print label={label} image={image} named={false} sizes="28rem" />
        <Mark drawing={tape} w={30} h={11} seed={n + 2} className="notes-tape" style={at(PHOTO.w / 2, -6, 30, 11)} />
      </div>
      <div data-food={slug} className="notes-food" style={at(0, PAGE.h - FOOD.h, FOOD.w, FOOD.h)} />
      <div data-steam={n === FIRST || undefined} className="notes-steam" style={at(STEAM.x, STEAM.y, STEAM.w, STEAM.h)}>
        <Mark drawing={WISPS[n]} w={STEAM.w} h={16} seed={n + 1} />
      </div>
    </Page>
  );
}
const WISPS = RECIPES.map(({ slug }) => wisps(slug, STEAM.w, 3));
const TITLE_LINE = underline(36);
const LINES = RECIPES.map(({ label }) => underline(written(label) * 18));

export function Kitchen() {
  const player = useRef<Turning>(null);
  const begin = useCallback((stage: HTMLElement) => (player.current = turning(stage, FIRST)), []);
  const turnTo = (n: number) => player.current?.turnTo(n);
  return (
    <Scene begin={begin} label="In the kitchen" className="notebook">
      <Book>
        <ListPage part="list" />
        <ListPage part="back" hidden />
        {RECIPES.map(({ slug }, n) => (
          <RecipePage key={slug} n={n} onTab={turnTo} />
        ))}
        <WeekPage part="leaf" />
        <span data-edge className="notes-edge" />
      </Book>
    </Scene>
  );
}
