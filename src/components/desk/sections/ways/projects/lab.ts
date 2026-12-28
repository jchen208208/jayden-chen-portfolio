import { remembered } from "../../scroll/Board";

/** Development only: which ways are on trial in Projects. */

export const LIST = { pile: "The pile", through: "Through the screen", none: "As it is now" } as const;
export const PAGE = { next: "Next window", none: "As it is now" } as const;
export const lab = remembered("projects-lab-1", { list: LIST, page: PAGE });
