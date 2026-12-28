/** Development only: the little window that stands for a project in the row of
 *  them, in the desk's letters (`pixel/palette.ts`). */

export const LITTLE = [
  "bbbbbbbbbbbbb",
  "bkbkbkbbbbbbc",
  "bcccccccccccc",
  "bkkkkkkkkkkkc",
  "bkkkkkkkkkkkc",
  "bkkkkkkkkkkkc",
  "bkkkkkkkkkkkc",
  "bkkkkkkkkkkkc",
  "bkkkkkkkkkkkc",
  "ccccccccccccc",
] as const;

/** the next one's: lit, with a picture in it */
export const LITTLE_LIT = [
  "vvvvvvvvvvvvv",
  "vkvkvkvxxxxxy",
  "vyyyyyyyyyyyy",
  "vkkkkkkkkkkky",
  "vkkkkkkkxxkky",
  "vkkkxkkkxxkky",
  "vkkxxxkkkkkky",
  "vkxxxxxkxkkky",
  "vxxxxxxxxxxky",
  "yyyyyyyyyyyyy",
] as const;

/** down, which is the way to go on */
export const ARROW = [
  "....vv....",
  "....vv....",
  "....vv....",
  "....vv....",
  "vv..vv..vv",
  ".vv.vv.vv.",
  "..vvvvvv..",
  "...vvvv...",
  "....vv....",
] as const;
