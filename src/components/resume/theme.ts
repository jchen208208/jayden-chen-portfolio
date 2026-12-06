import type { ComponentType, ReactNode } from "react";

/**
 * A look for the résumé page, on trial on the dev board
 * (`/dev/resume-themes`). The page's top — the way back, the heading, the
 * download buttons — is the same in every one; a theme draws the rest.
 */
export type ResumeTheme = {
  id: string;
  name: string;
  /** behind the whole page, out in the margins either side of the column */
  Backdrop?: ComponentType;
  /** the résumé in its border, the social links under it, the tagline. The
   *  mat (`preview`) is square and flush, for the border to sit round. */
  Scene: ComponentType<{ preview: ReactNode; tagline: ReactNode }>;
  /** its scene runs to the very bottom of the page (the ground, the water)
   *  rather than stopping short of it */
  bleed?: boolean;
};
