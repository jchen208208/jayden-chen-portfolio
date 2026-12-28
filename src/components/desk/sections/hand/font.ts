import { Reenie_Beanie } from "next/font/google";

/** My own handwriting, in About's notebook: Reenie Beanie (SIL OFL, free for
 *  commercial use). How wide its letters are is kept in `letters.ts`, so a change
 *  here means measuring them again. Its variable goes on whatever it's all in. */
export const pen = Reenie_Beanie({
  variable: "--font-pen",
  subsets: ["latin"],
  weight: "400",
  display: "swap",
  preload: false,
});
