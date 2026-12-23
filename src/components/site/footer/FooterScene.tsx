"use client";

import FooterPond from "../pond/FooterPond";
import { useFooterChoice } from "./choice";
import SceneLayer from "./SceneLayer";

/** the footer's background, as the dev board has it (`choice.ts`) */
export default function FooterScene() {
  const { scene, words } = useFooterChoice();
  return scene === "pond" ? <FooterPond /> : <SceneLayer scene={scene} words={words} />;
}
