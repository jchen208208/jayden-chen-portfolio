import { remembered } from "../../scroll/Board";

/** Development only: the ways on to the next project that are on trial. */

export const ONWARD = { out: "Zoom out", fill: "Filling up", none: "As it is now" } as const;
export const lab = remembered("projects-lab-2", { page: ONWARD });
