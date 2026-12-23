import { DESK_GREYS } from "@/components/desk/pixel/palette";
import { DESK_FLOOR_START } from "@/lib/desk";
import { PROFILE } from "@/lib/site";
import CapsuleFooter from "./footer/CapsuleFooter";

/**
 * The end of the page, under the sign-off: who, the four sections again,
 * elsewhere and how to get in touch, in columns, with a capsule machine at
 * the end of them (`CapsuleFooter`) — all on a floor like the desk's, from one
 * end of it to the other. Under the floor, the ©.
 */
export default function SiteFooter() {
  return (
    // positioned, so it paints over the desk's pinned stage, whose bottom it
    // tucks up over (`FOOTER_TUCK` in `DeskStage`); see-through, as the
    // machine and the cast reach up beside the sign-off there
    <footer className="relative overflow-x-clip text-ink-soft">
      {/* the desk scene's own frame (`DeskScene`), so the floor's as wide as
          the desk's */}
      <div className="mx-auto w-full max-w-[1180px] px-4">
        <div style={{ marginInline: DESK_FLOOR_START }}>
          <CapsuleFooter />
          <div aria-hidden style={{ height: 3, background: DESK_GREYS.c }} />
          {/* as tall as this so the theme bar floating over the page's foot
              (`ThemeBar`) stays clear of the floor */}
          <p className="flex h-[63px] items-center text-sm">
            © {new Date().getFullYear()} {PROFILE.name}
          </p>
        </div>
      </div>
    </footer>
  );
}
