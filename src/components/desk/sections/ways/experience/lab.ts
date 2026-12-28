import { remembered } from "../../scroll/Board";

/** Development only: what's behind Experience, and behind each role's page. */

export const BACKDROP = { scenes: "A scene per role", none: "As it is now" } as const;
export const lab = remembered("experience-lab-2", { backdrop: BACKDROP });
