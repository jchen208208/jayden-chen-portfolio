"use client";

import { useLayoutEffect, useSyncExternalStore, type CSSProperties } from "react";
import { DEFAULT_THEME, THEMES, applyTheme, savedTheme } from "@/lib/theme";

/**
 * The theme bar: a dev-tools strip of swatches that swaps the site's one
 * light (`--glow` and its shades) for another. One bar, on every page, always
 * on screen in the bottom-right corner (rendered once, in the root layout).
 * The choice is kept in localStorage and put back on <html> before paint by
 * `THEME_SCRIPT` in the root layout; the active swatch is read straight off
 * <html>, so it's right whoever set it.
 *
 * It renders the same on the server and in the browser, whatever the page:
 * when it hid itself on "/", Vercel's daily re-render of "/" ran under the
 * path "/index" and put it in the HTML anyway, where React left it unwired —
 * a second bar that did nothing.
 */

function subscribe(onChange: () => void) {
  const mo = new MutationObserver(onChange);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => mo.disconnect();
}

const current = () => document.documentElement.dataset.theme ?? DEFAULT_THEME;

export default function ThemeBar() {
  const theme = useSyncExternalStore(subscribe, current, () => DEFAULT_THEME);

  // in dev, Strict Mode's remount resets <html> to its JSX attributes,
  // dropping the theme the head script set — put it back before paint
  useLayoutEffect(() => {
    const saved = savedTheme();
    if (saved) document.documentElement.dataset.theme = saved;
  }, []);

  return (
    <div role="group" aria-label="Colour theme" className="theme-bar">
      {THEMES.map((t) => (
        <button
          key={t.id}
          type="button"
          aria-label={t.id}
          aria-pressed={theme === t.id}
          title={t.id}
          className="theme-swatch"
          style={{ "--swatch": t.swatch } as CSSProperties}
          onClick={() => applyTheme(t.id)}
        />
      ))}
    </div>
  );
}
