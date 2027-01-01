import Ending from "./footer/Ending";

/**
 * The end of the page, under the sign-off: the other corner of the desk's room, and the
 * camp that's out of its window, with how to answer the page and the ways on from it
 * (`footer/Ending`). It tucks up over the foot of the desk's pinned stage (`FOOTER_TUCK`),
 * and is see-through, as there's only black there by then.
 */
export default function SiteFooter() {
  return (
    <footer className="relative text-ink-soft">
      <Ending />
    </footer>
  );
}
