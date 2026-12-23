/** The Drop's props (`dropScene.ts`), as letter grids in the desk's greys
 *  and the light's shades: lit from the upper left, like everything on the
 *  desk. `.` is empty. */

/** how wide the hatch's opening is */
const IN = 48;
/** its housing, hung from the line: a hinge block at either end, bolted on,
 *  with a lamp in it, and the frame's lip between them */
const BLOCK = ["aaaaaaaaaaa", "aeeeeeeeeeb", "aeckeeeeceb", "aeeeeeeeeeb", "aeekkkkkeeb", "aeekkkkkeeb", "aeekkkkkeeb", "aeeeeeeeeeb", "aecbeeebceb", ".bbbbbbbbb."];
export const HATCH = BLOCK.map((row, y) => row + (y === 0 ? "a" : y === 1 ? "e" : y === 2 ? "b" : ".").repeat(IN) + row);
/** what's behind the doors */
export const HATCH_MOUTH = Array.from({ length: 4 }, () => "k".repeat(IN));

/** the floor's lever, by the way back up */
export const LEVER = [
  "..............ooo.....",
  ".............oxvxo....",
  ".............ovnwxo...",
  ".............oxwxyo...",
  "..............oxyo....",
  ".............aboo.....",
  "............aab.......",
  "............ab........",
  "...........aab........",
  "...........ab.........",
  "..........aab.........",
  "..........ab..........",
  ".........aab..........",
  ".........ab...........",
  "....aaaaaaaaaaaaaa....",
  "...aeeeekkkkkkeeeeb...",
  "...aemeekkkkkkeemeb...",
  "...aeeeeeeeeeeeeeeb...",
  "..aaaaaaaaaaaaaaaaab..",
  "..aeeeeeeeeeeeeeeeeb..",
  "..abbbbbbbbbbbbbbbbb..",
];
/** …thrown over to the left */
export const LEVER_PULLED = LEVER.map((row, y) => (y < 14 ? [...row.padEnd(22, ".")].reverse().join("").replace(/[ab]+/g, (m) => (m.length === 1 ? "a" : `a${"a".repeat(Math.max(0, m.length - 2))}b`)) : row));
