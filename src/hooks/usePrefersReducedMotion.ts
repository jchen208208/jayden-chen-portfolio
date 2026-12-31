"use client";

import { useMediaQuery } from "./useMediaQuery";

/** `true` when the user asked for reduced motion. SSR-safe (returns `false`). */
export const usePrefersReducedMotion = () => useMediaQuery("(prefers-reduced-motion: reduce)");
