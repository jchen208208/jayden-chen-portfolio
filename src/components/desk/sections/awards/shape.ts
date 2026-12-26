/**
 * A shape to write in, art pixel row by row: where each row of it starts and
 * ends, or `null` where there's none of it.
 */
export type Span = readonly [from: number, to: number] | null;

/** as the two CSS shapes that keep words inside it, one floated to either side
 *  of a box `w` wide, each half of that (`ShapedText.tsx`) */
export function keepIn(spans: readonly Span[], w: number) {
  const pc = (v: number) => `${(v * 100).toFixed(2)}%`;
  const h = spans.length;
  const side = (how: (span: Span) => number) => spans.map((span, y) => [how(span), y] as const);
  // of its own half's width: how far in the left one reaches, and where the right one starts
  const left = side((span) => (span ? span[0] / (w / 2) : 1));
  const right = side((span) => (span ? span[1] / (w / 2) - 1 : 0));
  const down = (edge: readonly (readonly [number, number])[]) => edge.flatMap(([x, y]) => [`${pc(x)} ${pc(y / h)}`, `${pc(x)} ${pc((y + 1) / h)}`]);
  return {
    left: `polygon(0% 0%, ${down(left).join(", ")}, 0% 100%)`,
    right: `polygon(100% 0%, ${down(right).join(", ")}, 100% 100%)`,
  };
}
