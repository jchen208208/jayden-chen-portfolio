import { Jersey_10 } from "next/font/google";

/** What the next project's name is in: Jersey 10 (SIL OFL, free for
 *  commercial use). Its own pixels are the desk's, 3px, when it's set at 56px. */
export const jersey = Jersey_10({
  variable: "--font-jersey",
  subsets: ["latin"],
  weight: "400",
  display: "swap",
  preload: false,
});
