import { DESK_FLOOR_START } from "@/lib/desk";
import { PROFILE } from "@/lib/site";
import FooterDesign from "./footer/FooterDesign";
import FooterSwitch from "./footer/FooterSwitch";

/**
 * The end of the page, under the sign-off: a strip of words — who, the four
 * sections again, elsewhere, how to get in touch — and under it the cast,
 * on a floor from one end of the desk's to the other. Which design it is
 * comes from `footer/choice`. Under the floor, the ©.
 */
export default function SiteFooter() {
  return (
    // positioned, so it paints over the desk's pinned stage, whose bottom it
    // tucks up over (`FOOTER_TUCK_VH` in `DeskStage`)
    <footer className="relative overflow-x-clip bg-paper text-ink-soft">
      {/* the desk scene's own frame (`DeskScene`), so the floor's as wide as
          the desk's */}
      <div className="mx-auto w-full max-w-[1180px] px-4">
        <div className="relative" style={{ marginInline: DESK_FLOOR_START }}>
          <FooterDesign />
          {/* over the strip under the floor, which is as tall as this so the
              theme bar floating over the page's foot (`ThemeBar`) stays clear
              of the floor */}
          <p className="pointer-events-none absolute bottom-0 flex h-[63px] items-center text-sm">
            © {new Date().getFullYear()} {PROFILE.name}
          </p>
        </div>
      </div>
      <FooterSwitch />
    </footer>
  );
}
