import type { ComponentType } from "react";
import { share } from "../../passage/stage";

/**
 * What comes last in About, one after another on one stage that's pinned to the
 * window: the kitchen, the places and the music, and a way from each to the next
 * (`Chain.tsx`). Each has its own stretch of the scrolling, and is drawn from how
 * far through that is and nothing else, so it all runs backwards too.
 */

export type SceneId = "kitchen" | "places" | "music";

export type ScenePlayer = {
  /** it's `w` by `h` px now. Always called before anything's played */
  size?(w: number, h: number): void;
  /** `p` of the way through its own stretch, 0 to 1. `before`: how far through the
   *  join into it is, and `after`, the one out of it. While either's under way `p`
   *  is 0, or 1 */
  play(p: number, before: number, after: number): void;
  remove?(): void;
};

/** what a scene's told about where it is */
export type Setting = {
  /** with reduced motion nothing's pinned: a scene's a window tall, after the one
   *  before it, and only ever as it ends up */
  reduced: boolean;
  /** the open notebook that's under all this, till it's covered */
  notebook: HTMLElement | null;
};

/** `View` is one `Scene` (`Chain.tsx`), and `screens` how many windows of
 *  scrolling its stretch is */
export type SceneKind = { name: string; screens: number; View: ComponentType };

export type JoinParts = {
  /** its own layer, over everything: a window tall and wide */
  layer: HTMLElement;
  /** the scene that's going and the one that's coming, whatever's in them */
  from: HTMLElement;
  to: HTMLElement;
  /** which kitchen and which music are on */
  kitchen: string;
  music: string;
};
/** drawn `q` of the way through, 0 to 1. Both scenes are there all the while, the
 *  one that's going as it ended up and the one that's coming as it starts. What it
 *  does to them it undoes at 0 and at 1 */
export type JoinPlayer = { size?(w: number, h: number): void; play(q: number): void; remove?(): void };
export type Join = { screens: number; begin(parts: JoinParts): JoinPlayer };

/** takes it to `p` of the way through the scene `from` is in */
export function goTo(from: HTMLElement, p: number) {
  from.closest("[data-scene]")?.dispatchEvent(new CustomEvent("chain-go", { detail: p, bubbles: true }));
}

type Part = { el: HTMLElement; player: ScenePlayer; shown?: string };
type Joined = { el: HTMLElement; player: JoinPlayer; shown?: string };
/** a stretch of it, in windows from its start: a scene's or a join's */
export type Span = { id: string; from: number; to: number };

export class Links {
  private readonly scenes = new Map<string, Part>();
  private readonly joins = new Map<string, Joined>();
  private spans: readonly Span[] = [];
  private at: number | null = null;
  private box: readonly [number, number] | null = null;
  private still = false;
  /** where it's to be put back to, once it's been laid out otherwise */
  wanted: number | null = null;

  get total() {
    return this.spans.at(-1)?.to ?? 0;
  }

  span(id: string) {
    return this.spans.find((one) => one.id === id);
  }

  /** its stretches. If they've changed, how far it was through one's kept */
  lay(spans: readonly Span[], still: boolean) {
    const on = this.at ? this.spans.find(({ to }) => this.at! < to) ?? this.spans.at(-1) : undefined;
    const now = on && spans.find(({ id }) => id === on.id);
    this.wanted = on && now ? now.from + share(this.at!, on.from, on.to) * (now.to - now.from) : null;
    this.spans = spans;
    this.still = still;
  }

  add(id: SceneId, el: HTMLElement, player: ScenePlayer) {
    const part: Part = { el, player };
    this.scenes.set(id, part);
    if (this.box) player.size?.(...this.box);
    this.redraw();
    return () => {
      if (this.scenes.get(id) === part) this.scenes.delete(id);
    };
  }

  join(id: string, el: HTMLElement, player: JoinPlayer) {
    const joined: Joined = { el, player };
    this.joins.set(id, joined);
    if (this.box) player.size?.(...this.box);
    this.redraw();
    return () => {
      if (this.joins.get(id) === joined) this.joins.delete(id);
    };
  }

  scene(id: string) {
    return this.scenes.get(id);
  }

  size(w: number, h: number) {
    this.box = [w, h];
    for (const { player } of [...this.scenes.values(), ...this.joins.values()]) player.size?.(w, h);
    for (const one of [...this.scenes.values(), ...this.joins.values()]) one.shown = undefined;
  }

  private redraw() {
    if (this.at !== null && this.box) this.play(this.at);
  }

  /** draws it `at` windows from its start */
  play(at: number) {
    this.at = at;
    if (this.still) {
      for (const { el, player } of this.scenes.values()) {
        el.style.visibility = "";
        el.inert = false;
        player.play(1, 1, 0);
      }
      return;
    }
    const through = ({ from, to }: Span) => share(at, from, to);
    const join = (span: Span) => {
      const joined = this.joins.get(span.id);
      if (!joined) return;
      const p = through(span);
      joined.el.style.visibility = p > 0 && p < 1 ? "visible" : "hidden";
      if (joined.shown === String(p)) return;
      joined.shown = String(p);
      joined.player.play(p);
    };
    // The joins that aren't under way go first: what they undo in a scene mustn't
    // be what the one that is under way does to it
    const resting = (span: Span) => through(span) === 0 || through(span) === 1;
    this.spans.filter(resting).forEach(join);
    this.spans.forEach((span, n) => {
      const { id } = span;
      const [before, after] = [this.spans[n - 1], this.spans[n + 1]];
      const p = through(span);
      if (!resting(span)) join(span);
      const scene = this.scenes.get(id);
      if (!scene) return;
      const [q, r] = [before ? share(at, before.from, before.to) : 1, after ? share(at, after.from, after.to) : 0];
      const on = at > (before?.from ?? 0) && r < 1;
      scene.el.style.visibility = on ? "visible" : "hidden";
      // (while it's on its way in, clicks are still for the one that's going)
      scene.el.inert = !on || q < 1;
      if (scene.shown === `${p} ${q} ${r}`) return;
      scene.shown = `${p} ${q} ${r}`;
      scene.player.play(p, q, r);
    });
  }
}
