import { useCallback } from "react";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { toTop } from "../toTop";

/** the way back up, where there's no goodbye first */
export function useUp() {
  const reduced = usePrefersReducedMotion();
  return useCallback(() => toTop(reduced ? "instant" : "smooth"), [reduced]);
}
