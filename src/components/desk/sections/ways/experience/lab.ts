import { remembered } from "../../scroll/Board";

/** Development only: which ways are on trial in Experience. */

export const LIST = { cities: "City to city", lights: "Lights on", none: "As it is now" } as const;
export const PAGE = { dots: "Dots", none: "As it is now" } as const;
export const lab = remembered("experience-lab-1", { list: LIST, page: PAGE });
