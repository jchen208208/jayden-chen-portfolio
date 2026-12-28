import { remembered } from "../scroll/Board";

/** Development only: which way into the awards. It goes, with the other, once
 *  one of them's picked. */

export const WAY_NAMES = { laurels: "The laurels", cup: "The cup" } as const;
export type WayId = keyof typeof WAY_NAMES;
export const wayLab = remembered("passage-lab-6", { way: WAY_NAMES });
export const useWay = () => wayLab.use().way;
