/**
 * Setting the story: which words go on which line. It's worked out without a
 * browser: in letters, for type whose letters are all as wide as each other, or
 * by how wide each one is (`Face`). No React in here, so Node can load it.
 */

/** a word, and whether it's in one of the stressed parts */
export type Word = { text: string; heavy: boolean };

export function wordsOf(text: string, stressed: readonly string[]): Word[] {
  const parts = stressed.flatMap((part) => (text.includes(part) ? [[text.indexOf(part), text.indexOf(part) + part.length]] : []));
  let at = 0;
  return text.split(" ").map((word) => {
    const from = at;
    at += word.length + 1;
    return { text: word, heavy: parts.some(([a, b]) => from >= a && from < b) };
  });
}

/** how long some words are on one line */
export const lengthOf = (words: readonly Word[]) => words.reduce((sum, { text }) => sum + text.length + 1, -1);

/** how wide a word is, and the space after it */
export type Face = { of: (text: string) => number; space: number };
const TYPED: Face = { of: (text) => text.length, space: 1 };

/** the words in the least ragged set of lines there is, with `room(n)` letters
 *  on the `n`th (or that much of whatever `face` measures in) */
export function fit(words: readonly Word[], room: (line: number) => number, face = TYPED): Word[][] {
  type Set = { cost: number; next: number };
  const known = new Map<string, Set>();
  /** the best way to go on from word `a` at line `line` */
  const from = (a: number, line: number): Set => {
    if (a === words.length) return { cost: 0, next: a };
    const key = `${a} ${line}`;
    let best = known.get(key);
    if (best) return best;
    best = { cost: Infinity, next: a + 1 };
    for (let b = a + 1, used = -face.space; b <= words.length; b++) {
      used += face.of(words[b - 1].text) + face.space;
      if (used > room(line)) break;
      // (the last can be short, but not a word on its own)
      const spare = b === words.length ? Math.max(0, room(line) * 0.4 - used) : room(line) - used;
      const cost = from(b, line + 1).cost + spare ** 2;
      if (cost < best.cost) best = { cost, next: b };
    }
    known.set(key, best);
    return best;
  };
  const lines: Word[][] = [];
  for (let a = 0; a < words.length; ) {
    const { next } = from(a, lines.length);
    lines.push(words.slice(a, next));
    a = next;
  }
  return lines;
}

/** the same, in as few lines as `most` letters across takes, and as even */
export function even(words: readonly Word[], most: number): Word[][] {
  let lines = fit(words, () => most);
  for (let room = most - 1; room > 0; room--) {
    const tighter = fit(words, () => room);
    if (tighter.length > lines.length || tighter.some((line) => lengthOf(line) > room)) break;
    lines = tighter;
  }
  return lines;
}
