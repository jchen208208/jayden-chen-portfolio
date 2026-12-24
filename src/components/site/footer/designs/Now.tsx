"use client";

import CapsuleFooter from "../CapsuleFooter";
import type { DesignProps } from "../FooterDesign";
import Foot from "./Foot";

/** the one that's live: the capsule machine */
export default function Now({ copyright }: DesignProps) {
  return (
    <>
      <CapsuleFooter />
      <Foot>{copyright}</Foot>
    </>
  );
}
