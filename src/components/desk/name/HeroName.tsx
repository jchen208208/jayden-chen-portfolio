"use client";

import { useSyncExternalStore } from "react";
import { PROFILE } from "@/lib/site";
import ContributionName from "../ContributionName";
import { getChoice, SERVER_CHOICE, subscribe } from "./devChoice";
import NameArt from "./NameArt";
import "./remake/fx.css";
import NameDevPanel from "./NameDevPanel";

/**
 * The title's name. In production it's still the contribution squares; in
 * development it's whichever design is picked on the dev panel
 * (`NameDevPanel`), so each can be judged in place over the desk. Once one's
 * chosen this goes back to rendering just that.
 */
export default function HeroName() {
  if (process.env.NODE_ENV === "production") return <ContributionName />;
  return <DevHeroName />;
}

function DevHeroName() {
  const choice = useSyncExternalStore(subscribe, getChoice, () => SERVER_CHOICE);
  return (
    <>
      {choice.design === "squares" ? (
        <ContributionName key={choice.take} />
      ) : (
        <h1>
          <span className="sr-only">{PROFILE.name}</span>
          <NameArt
            key={`${choice.design}-${choice.entrance}-${choice.take}`}
            picks={choice.picks}
            design={choice.design}
            entrance={choice.entrance}
            text={PROFILE.name}
          />
        </h1>
      )}
      <NameDevPanel />
    </>
  );
}
