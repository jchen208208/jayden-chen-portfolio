import { ROTOM_DEX } from "../../rotomDexArt";
import { Sheet } from "./kit";

/** RotomShell's window, the Rotom Dex, small enough to hold. */

const TO_DESK: Record<string, string> = { p: "v", g: "x", d: "y", b: "z", k: "k", w: "n" };
/** this many of its own pixels to one of these */
const OF = 4 / 3;
/** what stands out the most, where some of them come together */
const FIRST = "wkbdpg.";
const smaller = (() => {
  const [w, h] = [Math.floor(ROTOM_DEX[0].length / OF), Math.floor(ROTOM_DEX.length / OF)];
  return Array.from({ length: h }, (_, y) =>
    Array.from({ length: w }, (_, x) => {
      const much: Record<string, number> = {};
      for (let j = Math.floor(y * OF); j < (y + 1) * OF; j++)
        for (let i = Math.floor(x * OF); i < (x + 1) * OF; i++) {
          const [a, b] = [Math.min(i + 1, (x + 1) * OF) - Math.max(i, x * OF), Math.min(j + 1, (y + 1) * OF) - Math.max(j, y * OF)];
          const ink = ROTOM_DEX[j]?.[i] ?? ".";
          much[ink] = (much[ink] ?? 0) + a * b;
        }
      const most = Object.keys(much).sort((p, q) => much[q] - much[p] || FIRST.indexOf(p) - FIRST.indexOf(q))[0];
      return most === "." ? "." : (TO_DESK[most] ?? "k");
    }).join(""),
  );
})();
/** what's empty round it's cut off */
const cut = {
  top: smaller.findIndex((row) => /[^.]/.test(row)),
  bottom: smaller.findLastIndex((row) => /[^.]/.test(row)),
  left: Math.min(...smaller.map((row) => row.search(/[^.]/)).filter((n) => n >= 0)),
  right: Math.max(...smaller.map((row) => row.replace(/\.+$/, "").length)),
};
/** `whole`: where all of it is, with that, as its page has it */
export const DEX = { w: cut.right - cut.left, h: cut.bottom - cut.top + 1, whole: { x: -cut.left, y: -cut.top, w: smaller[0].length, h: smaller.length } };

/** its screen, on that */
const SCREEN = { x: Math.round(46 / OF) - cut.left, y: Math.round(62 / OF) - cut.top, w: Math.round(68 / OF), h: Math.round(41 / OF) };
/** `on`: how much is on its screen, and `caret`: whether that's lit */
export function dex(on = 0, caret = true, g = new Sheet(DEX.w, DEX.h)) {
  const { x, y, w, h } = SCREEN;
  g.rect(x, y, w, h, "s");
  // (a shell's prompt)
  g.put(x + 5, y + 6, ["xx....", ".xx...", "..xx..", "...xx.", "..xx..", ".xx...", "xx...."]);
  for (let n = 0; n < Math.min(6, on); n++) g.rect(x + 14 + n * 5, y + 9, 4, 2, "v");
  if (caret) g.rect(x + 14 + Math.min(6, on) * 5, y + 6, 4, 7, "x");
  return g.put(-cut.left, -cut.top, smaller);
}
