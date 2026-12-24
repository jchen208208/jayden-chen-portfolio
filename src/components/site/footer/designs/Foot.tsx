import type { ReactNode } from "react";
import { DESK_GREYS } from "@/components/desk/pixel/palette";

/**
 * The footer's floor, and what's under it: the ©, and the way back up beside
 * it. As tall as this so the theme bar floating over the page's foot
 * (`ThemeBar`) stays clear of the floor.
 */
export default function Foot({ children, up }: { children: ReactNode; up?: () => void }) {
  return (
    <>
      <div aria-hidden style={{ height: 3, background: DESK_GREYS.c }} />
      <div className="flex h-[63px] items-center gap-7 text-sm">
        <p>{children}</p>
        {up && (
          <button type="button" onClick={up} className="fd-up">
            Back to top <span aria-hidden>↑</span>
          </button>
        )}
      </div>
    </>
  );
}
