import { lag } from "./lag";
import NameArt from "./name/NameArt";

/** how tall they are, px, on anything as wide as the desk */
export const WORDS_H = 187;

/**
 * The sign-off's words: a "Hi!" in pixel-art objects like the hero name
 * (`NameArt`), then, in the desk screens' face (VT323, `font-screen`, as their
 * `/projects`-style labels), an invitation and what Jayden's looking for, with
 * `#opentowork` in the one light (`--glow`). Update the term once it's filled.
 * Each line trails the one over it as they come up (`lag`).
 */
export default function SignOffWords() {
  return (
    <div className="flex flex-col items-start text-left">
      <h2 id="after-desk" className="lag" style={lag(0.08)}>
        <span className="sr-only">Hi!</span>
        <NameArt text="Hi!" />
      </h2>
      <p className="lag mt-[18px] font-screen text-[1.75rem] leading-[1.1] text-white" style={lag(0.42)}>Like my work? Let&apos;s build something together!</p>
      <p className="lag mt-2.5 font-screen text-[1.375rem] leading-[1.1] text-white/65" style={lag(0.76)}>
        <span className="text-[var(--glow)]">#opentowork</span> · Looking for a Summer 2027 internship
      </p>
    </div>
  );
}
