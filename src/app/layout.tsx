import type { Metadata, Viewport } from "next";
import { Caveat, Caveat_Brush, Chakra_Petch, Fraunces, Inter, JetBrains_Mono, Orbitron, VT323 } from "next/font/google";
import ThemeBar from "@/components/site/ThemeBar";
import { THEME_SCRIPT } from "@/lib/theme";
import "./globals.css";

// Chakra Petch (SIL OFL — free for commercial use) — the title face: section
// and card titles, the hero's tagline and its résumé button. The hero name is
// not text but pixel art (`NameArt`).
const chakraPetch = Chakra_Petch({
  variable: "--font-chakra",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  display: "swap",
});

// Orbitron (SIL OFL — free for commercial use) — the Skills page's face: its
// title, group labels, sticker names and the mat's ruler numbers. A techno
// step up from Chakra Petch; variable weight, so one file covers all of them.
const orbitron = Orbitron({
  variable: "--font-orbitron",
  subsets: ["latin"],
  display: "swap",
});

const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  display: "swap",
  axes: ["SOFT", "opsz"],
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains",
  subsets: ["latin"],
  display: "swap",
});

// VT323 (SIL OFL — free for commercial use) — the desk screens' face: each
// screen's section name. Traced from the DEC VT320 terminal's character set,
// so the glass reads as an old monitor; it pairs with the hero name's pixel
// squares.
const vt323 = VT323({
  variable: "--font-vt323",
  subsets: ["latin"],
  weight: "400",
  display: "swap",
});

// Caveat (SIL OFL — free for commercial use) — the visitors' handwriting, on
// the sticky notes they leave (`souvenir/Note`). It has the accents and the
// Cyrillic other people's names need. Not preloaded: the notes are at the foot
// of the page.
const caveat = Caveat({
  variable: "--font-hand",
  subsets: ["latin"],
  display: "swap",
  preload: false,
});

// Caveat Brush (SIL OFL — free for commercial use) — the camp's signs at the
// foot of the page, as if painted on the wood with a brush: the same hand as
// the notes', thicker. Not preloaded either, as above.
const caveatBrush = Caveat_Brush({
  variable: "--font-brush",
  subsets: ["latin"],
  weight: "400",
  display: "swap",
  preload: false,
});

export const metadata: Metadata = {
  title: "Jayden Chen — Portfolio",
  description:
    "Jayden Chen — Computer Engineering @ Waterloo. A portfolio built around the desk: four screens, one each for projects, skills, experience, and about.",
};

/**
 * Phones and tablets get the desktop site, zoomed out to fit, rather than a
 * narrow layout of their own: the page is always laid out 1280px wide — the
 * width at which every wide-screen piece (`xl:`) shows — and the browser
 * scales that down to the screen. `initialScale` is cleared on purpose: Next's
 * default `initial-scale=1` would open it at full size, showing only its left
 * third. Desktop browsers ignore this tag.
 */
export const viewport: Viewport = {
  width: 1280,
  initialScale: undefined,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      data-scroll-behavior="smooth"
      className={`${fraunces.variable} ${inter.variable} ${jetbrainsMono.variable} ${chakraPetch.variable} ${orbitron.variable} ${vt323.variable} ${caveat.variable} ${caveatBrush.variable} h-full antialiased`}
    >
      <head>
        {/* the saved colour theme (`ThemeBar`), on <html> before first paint */}
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      {/* suppressHydrationWarning: the user's browser runs an extension (QuillBot)
          that mutates the DOM before hydration. */}
      <body suppressHydrationWarning className="min-h-full bg-paper text-ink">
        {children}
        <ThemeBar />
      </body>
    </html>
  );
}
