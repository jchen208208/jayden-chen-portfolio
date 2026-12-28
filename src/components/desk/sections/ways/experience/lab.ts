import { remembered } from "../../scroll/Board";

/** Development only: what's behind a role's own page. */

export const BEHIND = { land: "A landscape", none: "Shanghai, as it is now" } as const;
export const lab = remembered("experience-lab-3", { page: BEHIND });
