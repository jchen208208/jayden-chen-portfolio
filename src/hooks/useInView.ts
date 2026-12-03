"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Whether an element is on screen: `once` (the default) stays true after
 * the first time, for something that should play when it's first reached;
 * otherwise it follows the element in and out, for something that should
 * only run while it can be seen. Works inside a scrolling frame
 * (`FocusFrame`) too, since it watches against the viewport.
 */
export function useInView<T extends Element>({
  once = true,
  rootMargin = "0px 0px -15% 0px",
}: { once?: boolean; rootMargin?: string } = {}) {
  const ref = useRef<T | null>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          if (once) io.disconnect();
        } else if (!once) {
          setInView(false);
        }
      },
      { rootMargin },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [once, rootMargin]);

  return [ref, inView] as const;
}
