"use client";

import { useSyncExternalStore } from "react";
import { ContributionWord } from "../ContributionName";
import { getChoice, SERVER_CHOICE, subscribe } from "./devChoice";
import NameArt from "./NameArt";
import "./remake/fx.css";

/**
 * The "Hi!" under the desk, which follows the hero name (`HeroName`). In
 * production it's still the contribution squares; in development, while the
 * dev panel shows Objects 2, it's drawn in objects too, each letter the
 * candidate picked for it on the panel. The other designs can't spell it,
 * so they leave it in squares. Decorative: its heading carries the word.
 */
export default function HiWord({ seed }: { seed: number }) {
  if (process.env.NODE_ENV === "production") return <ContributionWord text="Hi!" seed={seed} />;
  return <DevHiWord seed={seed} />;
}

function DevHiWord({ seed }: { seed: number }) {
  const choice = useSyncExternalStore(subscribe, getChoice, () => SERVER_CHOICE);
  if (choice.design !== "objects2") return <ContributionWord text="Hi!" seed={seed} />;
  return (
    <NameArt
      key={`${choice.entrance}-${choice.take}`}
      design="objects2"
      entrance={choice.entrance}
      text="Hi!"
      picks={choice.hiPicks}
    />
  );
}
