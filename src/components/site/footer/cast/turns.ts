/** Whose turn it is in the footer. */

export const shuffled = <T,>(list: readonly T[]) => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

/** goes through a list shuffled, over and over, never the same one twice running */
export function deck<T>(all: readonly T[]) {
  let left: T[] = [];
  let on: T | undefined;
  const next = (): T => {
    if (!left.length) {
      left = shuffled(all);
      if (left[0] === on) left.push(left.shift()!);
    }
    on = left.shift()!;
    return on;
  };
  return { next, now: (): T => on ?? next() };
}
