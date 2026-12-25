import type { CSSProperties } from "react";
import "./parallax.css";

/**
 * Depth for a piece of the sign-off (`DeskStage`): with the class `parallax`,
 * it goes up the screen slower than the page by `slower`, a share of the
 * page's speed: more the further back it is, under 0 for what's nearer than the
 * page. It goes by `--to-go`, how far the page still has to scroll, so it's
 * wherever the scroll has it, with nothing left to catch up, and in its place at
 * the page's end. Without that, as under `prefers-reduced-motion`, it's
 * always in its place.
 */
export const parallax = (slower: number) => ({ "--slower": slower }) as CSSProperties;
