/**
 * "/" — the desk at rest. The visible scene is the persistent `<DeskStage>` in
 * the layout; this route just contributes the page heading.
 *
 * The heading is pinned to the very top of the page (`top-px` undoes
 * sr-only's -1px margin). Next scrolls to a page's first element when you
 * arrive from another layout (the résumé's "Back to the desk"), and left
 * where it falls — after the footer in the layout — it took you to the footer.
 */
export default function Home() {
  return <h1 className="sr-only top-px">Jayden Chen — developer &amp; hardware tinkerer</h1>;
}
