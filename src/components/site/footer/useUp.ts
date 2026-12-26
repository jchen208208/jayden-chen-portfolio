import { useCallback } from "react";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";

/** back to the top of the page, taking the keyboard's place on it along */
export function useUp() {
  const reduced = usePrefersReducedMotion();
  return useCallback(() => {
    window.scrollTo({ top: 0, behavior: reduced ? "instant" : "smooth" });
    const { body } = document;
    body.tabIndex = -1;
    body.focus({ preventScroll: true });
    body.removeAttribute("tabindex");
  }, [reduced]);
}
