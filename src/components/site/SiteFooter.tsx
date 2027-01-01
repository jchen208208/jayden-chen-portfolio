import Ending from "./footer/Ending";

/**
 * The end of the page, under the sign-off: the other corner of the desk's room, and the
 * camp that's out of its window, with how to answer the page and the ways on from it
 * (`footer/Ending`). It tucks up over the foot of the desk's pinned stage (`FOOTER_TUCK`),
 * and is see-through, as there's only black there by then.
 */
export default function SiteFooter() {
  return (
    // (a flow root, or its own margin and the desk's over it would come to only one. It lies
    // over the foot of the souvenirs, so only the links in it take the mouse)
    <footer className="pointer-events-none relative flow-root text-ink-soft">
      <Ending />
    </footer>
  );
}
