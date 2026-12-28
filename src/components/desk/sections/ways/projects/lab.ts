import { remembered } from "../../scroll/Board";

/** Development only: the ways on to the next project that are on trial. */

export const ONWARD = { under: "Next page underneath", grows: "Grows into the page", across: "Slides across", fill: "Filling up", none: "As it is now" } as const;
export const lab = remembered("projects-lab-3", { page: ONWARD });
