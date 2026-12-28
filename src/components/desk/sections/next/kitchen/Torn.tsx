import type { CSSProperties } from "react";
import { KITCHEN } from "@/lib/site";
import { underline } from "../../awards/doodles";
import { px } from "../../awards/Drawn";
import { Ink } from "../../hand/Ink";
import { Writing, wordsIn } from "../../hand/Writing";
import { tape, tick, tickBox } from "./marks";
import { Book, Mark, Page, WeekPage } from "./Notebook";
import { LIST } from "./notes";
import { TORN } from "./tornArt";

/**
 * The notebook, from which what to buy gets torn: my week turns over, there's the
 * list on the next page, and that comes out along the rings and goes wherever it's
 * wanted (`tearing.ts`).
 */

/** the list: how big it's written, and its lines, as the page is ruled */
const [LINE, FIRST_LINE] = [17, 40];
const [ITEM, EACH] = [24, 2];
/** how far in it is, clear of where it's torn */
const IN = 12;
const lineOf = (n: number) => FIRST_LINE + (1 + n * EACH) * LINE;
const at = (x: number, y: number, w: number, h: number): CSSProperties => ({ left: px(x), top: px(y), width: px(w), height: px(h) });

/** `taped`: it's stuck up with a bit of tape where it ends up */
export const TornList = ({ taped = false }: { taped?: boolean }) => (
  <Book className="torn" style={TORN as CSSProperties}>
    <span className="torn-cover" />
    <Page side="left" part="list" />
    <Page side="left" part="back" hidden />
    <Page side="right" part="stub" />
    <Page side="right" part="sheet">
      <h4 className="planner-title hand" style={{ left: px(IN) }}>
        {KITCHEN.list.title}
        <Ink drawing={TITLE_LINE} w={36} h={4} seed={6} className="planner-line" />
      </h4>
      <ul className="hand">
        {LIST.map((item, n) => (
          <li key={item} data-item={n}>
            <span className="notes-item" style={{ top: px(lineOf(n) - ITEM * 0.79), left: px(IN + 24), fontSize: px(ITEM) }}>
              <Writing words={wordsIn(item)} seed={n + 40} />
            </span>
            <Mark drawing={tickBox} w={12} h={12} seed={n + 5} className="notes-box" style={at(IN, lineOf(n) - 14, 14, 14)} />
            <Mark drawing={tick} w={18} h={16} seed={n + 9} className="notes-tick" style={at(IN + 0.5, lineOf(n) - 20, 21, 18.7)} />
          </li>
        ))}
      </ul>
    </Page>
    <WeekPage part="leaf" />
    <span data-edge className="notes-edge" />
    {taped && <Mark drawing={tape} w={30} h={11} seed={3} className="torn-tape" style={{ width: px(30), height: px(11) }} />}
  </Book>
);
const TITLE_LINE = underline(36);
