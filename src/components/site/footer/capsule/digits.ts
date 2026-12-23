/** figures, 3 × 5 */
export const DIGITS: Record<string, readonly string[]> = {
  "0": ["###", "#.#", "#.#", "#.#", "###"],
  "1": [".#.", "##.", ".#.", ".#.", "###"],
  "2": ["###", "..#", "###", "#..", "###"],
  "3": ["###", "..#", ".##", "..#", "###"],
  "4": ["#.#", "#.#", "###", "..#", "..#"],
  "5": ["###", "#..", "###", "..#", "###"],
  "6": ["###", "#..", "###", "#.#", "###"],
  "7": ["###", "..#", ".#.", ".#.", ".#."],
  "8": ["###", "#.#", "###", "#.#", "###"],
  "9": ["###", "#.#", "###", "..#", "###"],
};
export function drawDigits(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, size = 1) {
  [...text].forEach((d, i) =>
    DIGITS[d]?.forEach((row, j) =>
      [...row].forEach((on, k) => on === "#" && ctx.fillRect(x + (i * 4 + k) * size, y + j * size, size, size)),
    ),
  );
}
