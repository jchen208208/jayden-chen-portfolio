import type { Art, Stand, View } from ".";
import { GEAR } from "../kit/gear";
import { banner, books, shelf } from "../kit/shelf";

/** The trophy case: school's shelf over tennis's. */

const W = 520;
/** where a shelf is in its view, and how far past that it goes either way, to
 *  the case's sides */
const SHELF = 66;
const PAST = 250;
const LONG = shelf(W + PAST * 2);
/** six to a shelf, three behind each door, clear of where the two meet */
const at = (n: number) => (n < 3 ? 68 : 76) + n * 75;
const row = (...objects: Stand["object"][]) => objects.map((object, n): Stand => ({ object, x: at(n), y: SHELF, wide: 68 }));
const stood = (art: Art, x: number, y: number) => ({ art, x: Math.round(x - art.w / 2), y: y - art.h });

export const UPPER: View = {
  w: W,
  h: 124,
  things: [{ art: LONG, x: -PAST, y: SHELF }, { art: banner("SCHOOL"), x: 4, y: 1 }, stood(books(0), at(5), SHELF)],
  school: row("cup", "medal", "plaque", "certificate", "rosette"),
};

export const LOWER: View = {
  w: W,
  h: 124,
  things: [{ art: LONG, x: -PAST, y: SHELF }, { art: banner("TENNIS"), x: 4, y: 1 }],
  gear: [{ gear: "ballCan", x: 495, y: SHELF - GEAR.ballCan.h }],
  tennis: row("cups", "glass", "plate", "podium", "globe", "haul"),
};
