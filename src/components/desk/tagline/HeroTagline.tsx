"use client";

import { useSyncExternalStore } from "react";
import { getChoice, SERVER_CHOICE, subscribe } from "../name/devChoice";
import AnimatedTagline from "./AnimatedTagline";
import "./tagline.css";

/**
 * The two lines under the hero name. What brings them in is on trial — a
 * paper plane, a tennis ball or a cat — picked on the dev panel
 * (`name/NameDevPanel`); production has the plane until one's chosen.
 */
export default function HeroTagline() {
  if (process.env.NODE_ENV === "production") return <AnimatedTagline act="plane" />;
  return <DevHeroTagline />;
}

function DevHeroTagline() {
  const { tagline, take } = useSyncExternalStore(subscribe, getChoice, () => SERVER_CHOICE);
  return <AnimatedTagline key={`${tagline}-${take}`} act={tagline} />;
}
