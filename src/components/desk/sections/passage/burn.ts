import { EDGE, SCORCH, edgeInk, heatMap, holeAt, inOrder, lastHeat, sparkAt, sparksOf, type Spark } from "./fire";
import { IN_FRONT, addPixels, packed, share, type Box, type Raster, type Way } from "./stage";

/**
 * The film jams in the projector and burns through (`fire.ts`): it stops with
 * a jolt, scorches in the middle, and holes eat out from there till there's
 * none of it left, with the awards behind it all along.
 *
 * What's burnt away is really the awards being uncovered: they're over the
 * film, cut to the holes, and the burning edge is a canvas over the cut, an
 * art pixel to each of its own.
 */

/** the jolt as it jams: px up or down, one after another as the page scrolls */
const JOLTS = [0, -5, 4, -8, 6, -3, 2, 0];
const JAMMED = 0.07;
/** sparks for each 1000 art pixels of the window */
const SPARKS = 1;

export const burn: Way = {
  screens: 1.4,
  film: "held",
  begin({ layers, film, awards, controls }) {
    const edge = addPixels(layers, IN_FRONT);
    let box: Box | null = null;
    let fills = new Uint32Array();
    /** what it burns by, and the stage that was worked out for */
    let fire: {
      raster: Raster;
      map: Float32Array;
      going: ReturnType<typeof inOrder>;
      end: number;
      sparks: Spark[];
      fits: string;
    } | null = null;

    const play = (p: number) => {
      controls.hold(p > 0);
      const on = p > 0 && p < 1;
      edge.canvas.style.visibility = on ? "visible" : "hidden";
      if (!box || !fire || !on) {
        film.style.transform = awards.style.clipPath = "";
        return { film: p <= 0, awards: p >= 1 };
      }
      const { px, reel } = box;
      const { map, going, end, sparks } = fire;
      const { w, h, pixels } = fire.raster;
      const jolt = JOLTS[Math.min(JOLTS.length - 1, Math.floor(share(p, 0, JAMMED) * JOLTS.length))];
      film.style.transform = jolt ? `translateY(${(jolt * px) / 3}px)` : "";

      // it takes a moment to catch, then goes faster and faster
      const cold = SCORCH * 0.75;
      const heat = share(p, JAMMED / 2, 1) ** 1.2 * (end + cold) - cold;
      pixels.fill(0);
      const alight = going(heat, heat + SCORCH);
      for (let k = 0; k < alight.length; k++) {
        const i = alight[k];
        const ink = edgeInk(map[i] - heat, i % w, Math.floor(i / w));
        if (ink >= 0) pixels[i] = fills[ink];
      }
      for (const spark of sparks) {
        const at = sparkAt(spark, heat);
        if (at && at.x >= 0 && at.y >= 0 && at.x < w && at.y < h) pixels[at.y * w + at.x] = fills[at.ink];
      }
      edge.show();

      const holes = holeAt(heat);
      const [cx, cy] = [box.w / 2, (reel.top + reel.bottom) / 2];
      awards.style.clipPath = holes.length
        ? `path("${holes.map((points) => `M${points.map(([x, y]) => `${(cx + x * px).toFixed(1)} ${(cy + y * px).toFixed(1)}`).join("L")}Z`).join("")}")`
        : "";
      return { film: true, awards: holes.length > 0 };
    };

    return {
      *ready(to, inks) {
        box = to;
        fills = Uint32Array.from(EDGE, ([ink]) => packed(inks[ink]));
        const middle = (to.reel.top + to.reel.bottom) / 2 / to.px;
        const fits = [to.w, to.h, to.px, middle].join();
        if (fire?.fits === fits) return;
        fire = null;
        const raster = edge.fit(to);
        const { w, h } = raster;
        const map = yield* heatMap(w, h, w / 2, middle);
        const going = inOrder(map);
        const sparks = sparksOf(map, w, h, Math.round((w * h * SPARKS) / 1000));
        fire = { raster, map, going, end: lastHeat(map), sparks, fits };
      },
      play,
      remove() {
        controls.hold(false);
        film.style.transform = awards.style.clipPath = "";
        layers.replaceChildren();
      },
    };
  },
};
