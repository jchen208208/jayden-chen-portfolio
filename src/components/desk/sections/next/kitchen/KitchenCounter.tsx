"use client";

import { useCallback, useRef, type CSSProperties } from "react";
import { Drawn, px } from "../../awards/Drawn";
import { Scene } from "../chain/Chain";
import { Print } from "../Print";
import { AT, GOODS, STAGE, goingAlong, type Along } from "./along";
import { Cards } from "./Cards";
import { FOODS, footOf } from "./foodArt";
import { tape, wisps } from "./marks";
import { Mark } from "./Notebook";
import { FIRST, LIST, RECIPES } from "./notes";
import { TornList } from "./Torn";

/**
 * One kitchen, seen straight on, that's gone along (`along.ts`): what to buy's
 * torn out of the notebook and stuck on a cupboard, and lands on the worktop as
 * it's ticked off. Further along are the recipe box, whose card comes up out of
 * it, and the oven, which does what it says.
 */

const at = ({ x, y, w, h }: { x: number; y: number; w: number; h: number }): CSSProperties => ({ left: px(x), top: px(y), width: px(w), height: px(h) });
const WISPS = RECIPES.map(({ slug }) => wisps(slug, AT.steam.w, 3));

export function KitchenCounter() {
  const player = useRef<Along>(null);
  const begin = useCallback((stage: HTMLElement) => (player.current = goingAlong(stage, FIRST)), []);
  return (
    <Scene begin={begin} label="In the kitchen" className="counter">
      <div data-room className="kitchen-room">
        <div data-set className="kitchen-set" style={{ width: px(STAGE.w), height: px(STAGE.h) }}>
          <div data-world className="kitchen-world">
            <div data-kitchen className="kitchen-place" style={at(AT.kitchen)} />
            <div data-list className="kitchen-place" style={at(AT.list)} />
            {LIST.map((item, n) => FOODS[item] && <Drawn key={item} art={FOODS[item]} className="kitchen-good" style={{ left: px(GOODS[n]), top: px(AT.top - footOf(FOODS[item])) }} />)}
            <div data-cards className="kitchen-cards" style={at(AT.cards)}>
              <Cards onTab={(n) => player.current?.turnTo(n)} />
            </div>
            <div data-box className="kitchen-place" style={at(AT.box)} />
            <div data-oven className="kitchen-place" style={at(AT.oven)} />
            <div data-tray className="kitchen-place" style={at(AT.tray)} />
            {RECIPES.map(({ slug, label, image }, n) => (
              <div key={slug} data-photo={n} className="notes-photo" style={at(AT.photo)}>
                <Print label={label} image={image} named={false} sizes="28rem" />
                <Mark drawing={tape} w={30} h={11} seed={n + 2} className="notes-tape" style={at({ x: AT.photo.w / 2 - 15, y: -6, w: 30, h: 11 })} />
              </div>
            ))}
            <div data-steam className="kitchen-place kitchen-steam" style={at(AT.steam)}>
              {WISPS.map((drawing, n) => (
                <Mark key={n} drawing={drawing} w={AT.steam.w} h={16} seed={n + 3} />
              ))}
            </div>
          </div>
        </div>
      </div>
      <TornList taped />
    </Scene>
  );
}
