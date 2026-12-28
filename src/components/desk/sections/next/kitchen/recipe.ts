import { share } from "../../passage/stage";
import type { Steps } from "./cooking";

/**
 * Goes through a recipe's steps, one after another, between `from` and `to` of
 * the way: each is gone over in highlighter as it's got to (`--got`, `--swiped`
 * and `--gone`, 0 to 1, for `kitchen.css`). Hands back how far what's being made
 * has got through each.
 */
export function goThrough(steps: readonly HTMLElement[], p: number, from: number, to: number): Steps {
  const each = (to - from) / 3;
  for (const step of steps) {
    const at = from + each * Number(step.dataset.step);
    step.style.setProperty("--got", share(p, at - 0.01, at + each * 0.12).toFixed(3));
    step.style.setProperty("--swiped", share(p, at, at + each * 0.3).toFixed(3));
    step.style.setProperty("--gone", share(p, at + each, at + each * 1.2).toFixed(3));
  }
  return [0, 1, 2].map((n) => share(p, from + each * (n + 0.12), from + each * (n + 0.94))) as unknown as Steps;
}
