"use client";

import { useCallback, useRef, type CSSProperties } from "react";
import { px } from "../../awards/Drawn";
import { Scene } from "../chain/Chain";
import { AT, STAGE, bakingAlong, type Baking } from "./baking";
import { Cards } from "./Cards";
import { wisps } from "./marks";
import { Mark } from "./Notebook";
import { FIRST, RECIPES } from "./notes";
import { TornList } from "./Torn";

/**
 * A recipe and an oven, side by side on the worktop, working together
 * (`baking.ts`): what to buy's torn out of the notebook, ticked off and filed in
 * the recipe box, the pineapple buns' card comes up out of it, and the oven does
 * each step as it's gone through.
 */

const at = ({ x, y, w, h }: { x: number; y: number; w: number; h: number }): CSSProperties => ({ left: px(x), top: px(y), width: px(w), height: px(h) });
const WISPS = RECIPES.map(({ slug }) => wisps(slug, AT.steam.w, 2));

export function BakeAlong() {
  const player = useRef<Baking>(null);
  const begin = useCallback((stage: HTMLElement) => (player.current = bakingAlong(stage, FIRST)), []);
  return (
    <Scene begin={begin} label="In the kitchen" className="bake">
      <div data-room className="kitchen-room">
        <div data-set className="kitchen-set" style={{ width: px(STAGE.w), height: px(STAGE.h) }}>
          <span className="kitchen-top" style={{ top: px(AT.top) }} />
          <div data-list className="kitchen-place" style={at(AT.list)} />
          <div data-cards className="kitchen-cards" style={at(AT.cards)}>
            <Cards onTab={(n) => player.current?.turnTo(n)} photos />
          </div>
          <div data-box className="kitchen-place" style={at(AT.box)} />
          <div data-oven className="kitchen-place" style={at(AT.oven)} />
          <div data-steam className="kitchen-place kitchen-steam" style={at(AT.steam)}>
            {WISPS.map((drawing, n) => (
              <Mark key={n} drawing={drawing} w={AT.steam.w} h={16} seed={n + 3} />
            ))}
          </div>
        </div>
      </div>
      <TornList />
    </Scene>
  );
}
