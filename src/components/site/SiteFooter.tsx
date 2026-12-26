import { DESK_FLOOR_START } from "@/lib/desk";
import { PROFILE } from "@/lib/site";
import Books from "./footer/books/Books";
import FooterSwitch from "./footer/FooterSwitch";

/**
 * The end of the page, under the sign-off: who, the four sections again,
 * elsewhere and how to get in touch, all on a bookshelf as wide as the window
 * (`footer/books`). Under the shelf, the ©.
 */
export default function SiteFooter() {
  return (
    // positioned, so it paints over the desk's pinned stage, whose bottom it
    // tucks up over (`FOOTER_TUCK` in `DeskStage`); see-through, as what's at
    // the end of the words reaches up beside the sign-off there
    <footer className="relative overflow-x-clip text-ink-soft">
      {/* the desk scene's own frame (`DeskScene`), so the words are as
          wide as the desk's floor */}
      <div className="mx-auto w-full max-w-[1180px] px-4">
        <div style={{ marginInline: DESK_FLOOR_START }}>
          <Books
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
