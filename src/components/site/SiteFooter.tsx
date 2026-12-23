import { DESK_FLOOR_START } from "@/lib/desk";
import { PROFILE } from "@/lib/site";
import FooterScreen from "./footer/FooterScreen";
import Peek from "./footer/Peek";

/** the page's last words, answering the "Hi!" above — any letters will do
 *  (`footer/glyphs`), up to about this many across the screen */
const LAST_WORDS = "Bye for now!";
/** which way they're cut into tiles, picked for an even spread of light */
const SEED = 5;

/**
 * The end of the page, under the sign-off: one last screen, from one end of
 * the desk's floor to the other, with who, the four sections again, elsewhere
 * and how to get in touch on its glass (`Peek`), and a power button that goes
 * back up to the desk. Under its floor, the ©.
 */
export default function SiteFooter() {
  return (
    // positioned, so it paints over the desk's pinned stage, whose bottom it
    // tucks up over (`FOOTER_TUCK_VH` in `DeskStage`)
    <footer className="relative bg-paper text-ink-soft">
      {/* the desk scene's own frame (`DeskScene`), so the screen's as wide as
          the desk's floor line */}
      <div className="mx-auto w-full max-w-[1180px] px-4">
        <div style={{ marginInline: DESK_FLOOR_START }}>
          <FooterScreen line={LAST_WORDS} seed={SEED}>
            <Peek />
          </FooterScreen>
          {/* tall enough that the theme bar floating over the page's foot
              (`ThemeBar`) stays clear of the floor */}
          <p className="flex h-16 items-center text-sm">
            © {new Date().getFullYear()} {PROFILE.name}
          </p>
        </div>
      </div>
    </footer>
  );
}
