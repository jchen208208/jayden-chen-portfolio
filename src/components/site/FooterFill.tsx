import FooterBlocks, { FooterScatter } from "./FooterBlocks";

/** what fills the footer round its text: keycaps in both side gutters, and a
 *  sparser scatter of them behind the text */
export default function FooterFill() {
  return (
    <>
      <FooterBlocks side="left" />
      <FooterBlocks side="right" />
      <FooterScatter />
    </>
  );
}
