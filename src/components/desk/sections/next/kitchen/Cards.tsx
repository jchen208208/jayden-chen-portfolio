import type { CSSProperties } from "react";
import { underline } from "../../awards/doodles";
import { px } from "../../awards/Drawn";
import { Ink } from "../../hand/Ink";
import { written } from "../../hand/letters";
import { Writing, wordsIn } from "../../hand/Writing";
import { Print } from "../Print";
import { ring, tape } from "./marks";
import { Mark } from "./Notebook";
import { RECIPES } from "./notes";
import { CARD, TAB } from "./shuffling";

/**
 * The recipes, each on a card of its own that stands in the recipe box
 * (`shuffling.ts`): the one that's out in front of the others, which are only
 * seen by their tabs.
 */

const at = (x: number, y: number, w: number, h: number): CSSProperties => ({ left: px(x), top: px(y), width: px(w), height: px(h) });

/** how big it's written, and one line to the next */
const [TITLE, NEEDS, STEP, LINE] = [17.5, 11.6, 12.1, 17.5];
const EDGE = 8;
const PHOTO = { x: 47, y: 105, w: 104, h: 78 };

/** the tabs, one after another: as wide as what's on them */
const LABEL = 10.8;
const WIDE = RECIPES.map(({ label }) => Math.round(written(label) * LABEL + 12));
const FROM = WIDE.map((_, n) => 5 + WIDE.slice(0, n).reduce((sum, w) => sum + w + 3, 0));

const LINES = RECIPES.map(({ label }) => underline(written(label) * TITLE));

/** `photos`: each has its photo on it, for once it's been made */
export const Cards = ({ onTab, photos = false }: { onTab: (n: number) => void; photos?: boolean }) =>
  RECIPES.map(({ slug, label, image, needs, steps }, n) => (
    <article key={slug} data-card={n} className="card" style={{ width: px(CARD.w), height: px(CARD.h + TAB) }}>
      <button type="button" data-tab={n} onClick={() => onTab(n)} className="card-tab hand" style={{ ...at(FROM[n], 0, WIDE[n], TAB + 1), fontSize: px(LABEL) }}>
        {label}
      </button>
      <div data-face className="card-face hand" style={{ top: px(TAB) }}>
        <h4 className="card-title" style={{ left: px(EDGE), top: px(5), fontSize: px(TITLE) }}>
          {label}
          <Ink drawing={LINES[n]} w={written(label) * TITLE} h={4} seed={n + 8} className="planner-line" />
        </h4>
        <p className="notes-needs" style={{ left: px(EDGE), top: px(29), fontSize: px(NEEDS) }}>
          <Writing words={wordsIn(needs)} seed={n + 3} />
        </p>
        <ol>
          {steps.map((step, k) => (
            <li key={k} data-step={k} className="notes-step" style={{ left: px(EDGE), top: px(46 + k * LINE), fontSize: px(STEP) }}>
              <Mark drawing={ring} w={13} h={13} seed={k + 4} className="notes-ring" />
              <span className="notes-number">{k + 1}</span>
              <span className="notes-words" style={{ left: px(16) }}>
                <Writing words={wordsIn(step).map((word) => ({ ...word, heavy: true }))} seed={n * 7 + k} />
              </span>
            </li>
          ))}
        </ol>
        {photos && (
          <div data-photo className="notes-photo" style={at(PHOTO.x, PHOTO.y, PHOTO.w, PHOTO.h)}>
            <Print label={label} image={image} named={false} sizes="28rem" />
            <Mark drawing={tape} w={30} h={11} seed={n + 2} className="notes-tape" style={at(PHOTO.w / 2 - 15, -6, 30, 11)} />
          </div>
        )}
      </div>
    </article>
  ));
