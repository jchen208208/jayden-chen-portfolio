"use client";

import type { ReactNode } from "react";
import { useFooterChoice } from "./choice";
import Big from "./words/Big";
import Peek from "./words/Peek";
import Prompt from "./words/Prompt";

/** the footer's words, as the dev board has them (`choice.ts`): `plain` is
 *  today's columns */
export default function FooterWords({ plain }: { plain: ReactNode }) {
  const { words } = useFooterChoice();
  if (words === "peek") return <Peek />;
  if (words === "prompt") return <Prompt />;
  if (words === "big") return <Big />;
  return plain;
}
