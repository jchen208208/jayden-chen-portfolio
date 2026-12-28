import type { Project } from "@/lib/site";
import { ProjectWindow } from "../../projects";
import { RotomWindow } from "../../rotomWindow";
import { onWholePixel, placeAtTop } from "../onward";

/**
 * Development only: the next project's page as it is when it's opened, down to
 * its dates: what the end of this one turns into. It's put just where that page
 * will have it (`setOut`), so that going there can't be seen.
 */

/** as its page asks for it, so it's the same file */
const SIZES = "(min-width: 768px) 46rem, 100vw";

/** RotomShell's card is a picture with its window, the Dex, drawn in it: where
 *  that is, as a share of the card's own window */
export const DEX = { x: 0.209, y: 0.1216, w: 0.5747 };

/** its card's window is another picture than its page's */
export const hasOwnFace = (project: Project) => project.frame === "rotom" || !!project.pageImage;

/** a project's window as its card in the grid has it, but as sharp as its page's */
export function CardWindow({ project }: { project: Project }) {
  return <ProjectWindow project={project} sizes={SIZES} eager />;
}

export function NextPage({ project: p }: { project: Project }) {
  return (
    <>
      <p className="onward-back skills-heading section-title text-left text-[clamp(1.5rem,5vw,2.25rem)] uppercase leading-none">← Projects</p>
      <span className="onward-esc rounded px-2 py-1 font-mono text-xs text-white/60 ring-1 ring-inset ring-white/15">esc ✕</span>
      <div className="onward-page font-mono">
        <div className="onward-picture proj-card relative">
          {p.frame === "rotom" ? <RotomWindow project={p} sizes="(min-width: 768px) 17rem, 45vw" eager /> : <ProjectWindow project={{ ...p, image: p.pageImage ?? p.image }} sizes={SIZES} eager />}
        </div>
        <div className="onward-words flex flex-col gap-3">
          <p className="onward-title font-title text-[clamp(1.75rem,5vw,2.75rem)] uppercase leading-tight tracking-wide">{p.name}</p>
          <p className="onward-dates font-screen text-2xl uppercase leading-none text-[var(--glow)]">{p.period}</p>
        </div>
      </div>
    </>
  );
}

/** puts it all where its page will have it. Returns where its picture is */
export function setOut(stage: HTMLElement, scroller: HTMLElement) {
  onWholePixel(stage, scroller);
  const put = (part: string, like: string) => {
    const [el, own] = [stage.querySelector<HTMLElement>(part)!, scroller.querySelector<HTMLElement>(like)!];
    const at = placeAtTop(own, stage, scroller);
    el.style.left = `${at.x}px`;
    el.style.top = `${at.y}px`;
    return { el, at };
  };
  put(".onward-back", "button.section-title");
  put(".onward-esc", "button.section-title + button");
  const { el, at } = put(".onward-page", "article > .proj-card");
  el.style.width = `${at.w}px`;
  return at;
}
