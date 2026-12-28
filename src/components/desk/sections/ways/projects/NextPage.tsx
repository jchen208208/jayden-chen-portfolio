import type { Project } from "@/lib/site";
import { ProjectWindow } from "../../projects";
import { RotomWindow } from "../../rotomWindow";
import { placeAtTop } from "../onward";

/**
 * Development only: the next project's page as it is when it's opened, down to
 * its dates: what the end of this one turns into. It's put just where that page
 * will have it (`setOut`), so that going there can't be seen.
 */

/** as its page asks for it, so it's the same file */
const SIZES = "(min-width: 768px) 46rem, 100vw";

/** the top of a project's page: its picture, its name and its dates */
export function PageTop({ project: p, className }: { project: Project; className: string }) {
  return (
    <div className={`onward-top font-mono ${className}`}>
      <div className="onward-picture proj-card relative">
        {p.frame === "rotom" ? <RotomWindow project={p} sizes="(min-width: 768px) 17rem, 45vw" eager /> : <ProjectWindow project={{ ...p, image: p.pageImage ?? p.image }} sizes={SIZES} eager file={false} />}
      </div>
      <div className="onward-words flex flex-col gap-3">
        <p className="onward-title font-title text-[clamp(1.75rem,5vw,2.75rem)] uppercase leading-tight tracking-wide">{p.name}</p>
        <p className="onward-dates font-screen text-2xl uppercase leading-none text-[var(--glow)]">{p.period}</p>
      </div>
    </div>
  );
}

export function NextPage({ project }: { project: Project }) {
  return (
    <>
      <p className="onward-back skills-heading section-title text-left text-[clamp(1.5rem,5vw,2.25rem)] uppercase leading-none">← Projects</p>
      <span className="onward-esc rounded px-2 py-1 font-mono text-xs text-white/60 ring-1 ring-inset ring-white/15">esc ✕</span>
      <PageTop project={project} className="onward-page" />
    </>
  );
}

/** how brightly the window in it's lit, 0 to 1 */
export function light(top: HTMLElement, lit: number) {
  top.style.setProperty("--light", lit.toFixed(3));
  top.style.setProperty("--lit", `${(100 * lit).toFixed(1)}%`);
}

/** where the window itself is in its picture's own box, which can be wider, px */
export function windowIn(top: HTMLElement) {
  const box = top.querySelector(".onward-picture")!;
  const [on, its] = [box, box.querySelector(".rotom-window, .proj-window")!].map((el) => el.getBoundingClientRect());
  return { x: its.left - on.left, y: its.top - on.top, w: its.width, h: its.height };
}

/** puts it all where its page will have it. Returns where its picture is */
export function setOut(stage: HTMLElement, scroller: HTMLElement) {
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
