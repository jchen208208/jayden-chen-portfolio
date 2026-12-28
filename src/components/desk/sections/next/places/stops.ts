import { PLACES, photoOf } from "@/lib/site";
import type { Pt } from "../../hand/pen";
import { placed } from "./mapArt";

/** where a stop's photo goes on the map, by its top left, and the pen's line to it
 *  from the ring round the place. In the map's units */
type Laid = { photo: Pt; tie: readonly Pt[] };
type Layout = {
  /** where the place itself is, if it's been drawn a little way off: two of them
   *  would be on top of each other */
  at?: Pt;
  wide: Laid;
  /** and in a window that's tall, a phone's: there's room over the map, and under it */
  tall: Laid;
};

/** by its photo's name. The photos keep clear of the rings, the route and each
 *  other's names */
const LAYOUTS: Record<string, Layout> = {
  "florida-25": {
    wide: { photo: [207, 121], tie: [[255.4, 117.4], [254, 119.4], [252, 121]] },
    tall: { photo: [160, 258], tie: [[256.6, 117.4], [260, 160], [257, 210], [252, 258]] },
  },
  "what-a-view": {
    wide: { photo: [157, 12], tie: [[201, 74.8], [203.4, 67], [207, 56]] },
    tall: { photo: [160, -108], tie: [[201, 74.8], [206, 40], [204, 6], [200, -23]] },
  },
  "shanghai-26": {
    wide: { photo: [76, 114], tie: [[48, 108.8], [57, 111], [66, 115], [76, 121]] },
    tall: { photo: [46, 142], tie: [[46.4, 110.4], [52, 118], [60, 130], [64, 142]] },
  },
  "hunaglong-26": {
    at: [18.6, 101.6],
    wide: { photo: [8, 18], tie: [[17.8, 98.6], [14.6, 88], [13.4, 76], [15, 62]] },
    tall: { photo: [16, -108], tie: [[17.8, 98.6], [23, 60], [27, 16], [24, -23]] },
  },
  "chongching-26": {
    at: [27.4, 112.8],
    wide: { photo: [6, 121], tie: [[27.8, 115.8], [29.4, 118.4], [30, 121]] },
    tall: { photo: [16, 258], tie: [[27.8, 115.8], [34, 160], [32, 210], [36, 258]] },
  },
};
const ELSEWHERE: Laid = { photo: [140, 100], tie: [] };

/** the places I've been, with their photos, and where they are on the map */
export const STOPS = PLACES.stops.map((stop) => {
  const { at, wide = ELSEWHERE, tall = ELSEWHERE } = LAYOUTS[stop.photo] ?? {};
  return { ...photoOf(stop.photo), spot: at ?? placed(stop.at), wide, tall };
});
