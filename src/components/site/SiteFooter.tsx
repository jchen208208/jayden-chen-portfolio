import { DESK_FLOOR_START } from "@/lib/desk";
import { PROFILE } from "@/lib/site";
import FooterDesign from "./footer/FooterDesign";
import FooterSwitch from "./footer/FooterSwitch";

/**
 * The end of the page, under the sign-off: who, the four sections again,
 * elsewhere and how to get in touch, in columns, with something at the end of
 * them — one of a few designs while they're on trial (`footer/choice.ts`) —
 * all on a floor like the desk's, from one end of it to the other. Under the
 * floor, the ©.
 */
export default function SiteFooter() {
  return (
    // positioned, so it paints over the desk's pinned stage, whose bottom it
    // tucks up over (`FOOTER_TUCK` in `DeskStage`); see-through, as what's at
    // the end of the words reaches up beside the sign-off there
    <footer className="relative overflow-x-clip text-ink-soft">
      {/* the desk scene's own frame (`DeskScene`), so the floor's as wide as
          the desk's */}
      <div className="mx-auto w-full max-w-[1180px] px-4">
        <div style={{ marginInline: DESK_FLOOR_START }}>
          <FooterDesign
            copyright={
              <>
                © {new Date().getFullYear()} {PROFILE.name}
              </>
            }
          />
        </div>
      </div>
      <FooterSwitch />
    </footer>
  );
}
