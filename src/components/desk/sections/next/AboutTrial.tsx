"use client";

import { useContext, type CSSProperties } from "react";
import "./next.css"; // (first, for what each of them has of its own to go over it)
import { pen } from "../hand/font";
import { Passage } from "../passage/Passage";
import { WAY_NAMES, useWay, wayLab, type WayId } from "../passage/ways";
import { Board, Row, remembered } from "../scroll/Board";
import { Chain, holdOf, type Linked } from "./chain/Chain";
import { KITCHENS } from "./kitchen";
import { INTO_MUSIC, MUSICS } from "./music";
import { Songs } from "./music/songs";
import { INTO_PLACES, PLACES_SCENE } from "./places";

/**
 * Development only: from the film into the awards as the page scrolls, and what
 * comes after them, which isn't work: the kitchen, places I've been and music,
 * each going into the next (`chain/`).
 */

type KitchenId = keyof typeof KITCHENS;
type MusicId = keyof typeof MUSICS;
const namesOf = <Id extends string>(kinds: Record<Id, { name: string }>) => Object.fromEntries(Object.entries<{ name: string }>(kinds).map(([id, { name }]) => [id, name])) as Record<Id, string>;
const JOINS = { becomes: "Each becomes the next", folding: "Folding map" } as const;
const lab = remembered("next-lab-2", { kitchen: namesOf(KITCHENS), joins: JOINS, music: namesOf(MUSICS) });

export function AboutTrial({ active }: { active: boolean }) {
  const { kitchen, joins, music } = lab.use();
  const way = useWay();
  // (with no songs to be had there's no music)
  const songs = useContext(Songs).length > 0;
  const linked: Linked = {
    scenes: [["kitchen", KITCHENS[kitchen]], ["places", PLACES_SCENE], ...(songs ? ([["music", MUSICS[music]]] as const) : [])],
    joins: [INTO_PLACES[joins], INTO_MUSIC[joins]],
  };
  const hold = holdOf(linked);
  return (
    <div data-about className={`about-trial ${pen.variable}`} style={{ "--hold": hold } as CSSProperties}>
      <Passage active={active} last={false} hold={hold} />
      <Chain linked={linked} kitchen={kitchen} music={music} />
      <Board>
        <Row label="Way in" options={WAY_NAMES} on={way} onPick={(id) => wayLab.pick({ way: id as WayId })} />
        <Row label="Kitchen" options={lab.options.kitchen} on={kitchen} onPick={(id) => lab.pick({ kitchen: id as KitchenId })} />
        <Row label="Joins" options={JOINS} on={joins} onPick={(id) => lab.pick({ joins: id as keyof typeof JOINS })} />
        <Row label="Music" options={lab.options.music} on={music} onPick={(id) => lab.pick({ music: id as MusicId })} />
      </Board>
    </div>
  );
}
