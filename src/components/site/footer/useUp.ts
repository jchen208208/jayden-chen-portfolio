import { useCallback, type RefObject } from "react";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import type { Leaves } from "./cast/CastStage";
import { toTop } from "./toTop";

/** back to the top, once the scene's said goodbye */
export function useUp(scene: RefObject<Leaves | null>, flash?: () => void) {
  const reduced = usePrefersReducedMotion();
  return useCallback(() => {
    if (reduced) return toTop("instant");
    const go = () => toTop("smooth");
    if (!scene.current?.leave(go, flash)) go();
  }, [reduced, scene, flash]);
}
