import { DESK_FLOOR_START } from "@/lib/desk";
import { PROFILE } from "@/lib/site";
import Books from "./footer/books/Books";

/**
 * The end of the page, under the sign-off: who, the four sections again,
 * elsewhere and how to get in touch, all on a bookshelf (`footer/books`). Under
 * the shelf, in the corner, the ©.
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
          <Books />
        </div>
      </div>
      {/* in the window's corner, level with the theme bar in the other one */}
      <p className="flex h-[63px] items-center pl-5 font-screen text-[1.25rem] leading-none">
        © {new Date().getFullYear()} {PROFILE.name}
      </p>
    </footer>
  );
}
