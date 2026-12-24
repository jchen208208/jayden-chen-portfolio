import NameArt from "./name/NameArt";
import { parallax } from "./parallax";

/** how tall they are, px, on anything as wide as the desk */
export const WORDS_H = 187;

/**
 * The sign-off's words: a "Hi!" in pixel-art objects like the hero name
 * (`NameArt`), then, in the desk screens' face (VT323, `font-screen`, as their
 * `/projects`-style labels), an invitation and what Jayden's looking for, with
 * `#opentowork` in the one light (`--glow`). Update the term once it's filled.
 * The bottom line goes with the page, and those over it are a little further
 * back (`parallax`).
 */
export default function SignOffWords() {
  return (
    <div className="flex flex-col items-start text-left">
      <h2 id="after-desk" className="parallax" style={parallax(0.035)}>
        <span className="sr-only">Hi!</span>
        <NameArt text="Hi!" />
      </h2>
      <p className="parallax mt-[18px] font-screen text-[1.75rem] leading-[1.1] text-white" style={parallax(0.014)}>Like my work? Let&apos;s build something together!</p>
      <p className="mt-2.5 font-screen text-[1.375rem] leading-[1.1] text-white/65">
        <span className="text-[var(--glow)]">#opentowork</span> · Looking for a Summer 2027 internship
      </p>
    </div>
  );
}
