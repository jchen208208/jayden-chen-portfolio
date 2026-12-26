import type { ReactNode } from "react";
import type { keepIn } from "./shape";

/**
 * Words written inside a shape (`shape.ts`), `w` by `h` art pixels: something
 * floated down either side of them keeps every line within it. They're
 * ordinary text, so they can be selected, searched and read out.
 */
export function ShapedText({ sides, w, h, className = "", children }: { sides: ReturnType<typeof keepIn>; w: number; h: number; className?: string; children: ReactNode }) {
  return (
    <div className={`shaped ${className}`} style={{ width: `calc(${w} * var(--px))`, height: `calc(${h} * var(--px))` }}>
      <span aria-hidden className="shaped-side float-left" style={{ shapeOutside: sides.left }} />
      <span aria-hidden className="shaped-side float-right" style={{ shapeOutside: sides.right }} />
      {children}
    </div>
  );
}
