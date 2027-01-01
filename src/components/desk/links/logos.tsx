import { useId, type ReactNode } from "react";
import "./logos.css";

/**
 * GitHub's logo and LinkedIn's, each with a bit more to its own outline: a
 * cat's ears on the one, a chat bubble's tail on the other. Under the mouse
 * three bars of the light sweep across, only inside the shape.
 */

/** the logos themselves, each 24 across */
const GITHUB =
  "M12 .5C5.37.5 0 5.78 0 12.29c0 5.21 3.44 9.63 8.2 11.19.6.11.82-.25.82-.56 0-.28-.01-1.02-.02-2-3.34.71-4.04-1.58-4.04-1.58-.55-1.36-1.34-1.73-1.34-1.73-1.09-.73.08-.72.08-.72 1.2.08 1.84 1.22 1.84 1.22 1.07 1.8 2.81 1.28 3.5.98.11-.76.42-1.28.76-1.58-2.67-.3-5.47-1.31-5.47-5.83 0-1.29.47-2.34 1.24-3.17-.12-.3-.54-1.52.12-3.18 0 0 1.01-.32 3.3 1.21a11.6 11.6 0 0 1 6 0c2.29-1.53 3.3-1.21 3.3-1.21.66 1.66.24 2.88.12 3.18.77.83 1.24 1.88 1.24 3.17 0 4.53-2.81 5.53-5.49 5.82.43.36.81 1.08.81 2.18 0 1.58-.01 2.85-.01 3.24 0 .31.22.68.83.56A12.02 12.02 0 0 0 24 12.29C24 5.78 18.63.5 12 .5Z";
const LINKEDIN =
  "M20.45 20.45h-3.56v-5.57c0-1.33-.03-3.04-1.85-3.04-1.86 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28ZM5.34 7.43a2.07 2.07 0 1 1 0-4.14 2.07 2.07 0 0 1 0 4.14ZM7.12 20.45H3.56V9h3.56v11.45ZM22.22 0H1.77C.79 0 0 .77 0 1.72v20.56C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.72V1.72C24 .77 23.2 0 22.22 0Z";
/** what's added: its outline, from a little inside the logo's so there's no seam */
const TAIL = "M4.5 23V29.4Q4.5 31 5.8 29.9L13.5 23Z";
/** (and where on the logo's edge each ear springs up from) */
const EARS = [
  { d: "M1.2 7.4 1.9-1.3Q2-2.9 3.5-2.2L8.6.9Q4.2 3.8 1.2 7.4Z", from: "3.6px 4px" },
  { d: "M22.8 7.4 22.1-1.3Q22-2.9 20.5-2.2L15.4.9Q19.8 3.8 22.8 7.4Z", from: "20.4px 4px" },
];

/** how big a logo is, px, not counting what's been added to it */
const SIZE = 26;

function Shape({ name, logo, children }: { name: string; logo: string; children: ReactNode }) {
  // (there can be more than one of it on a page)
  const id = useId();
  return (
    <svg aria-hidden className={`hl-logo hl-${name}`} viewBox="0 0 24 24" width={SIZE} height={SIZE}>
      {/* (a mask, as a clip path leaves a hairline between the two) */}
      <mask id={id} maskUnits="userSpaceOnUse" x={0} y={-8} width={24} height={40} fill="#fff">
        <path d={logo} />
        {children}
      </mask>
      <g mask={`url(#${id})`}>
        <rect x={0} y={-8} width={24} height={40} fill="currentColor" />
        {[0, 1, 2].map((n) => (
          <rect key={n} className="hl-bar" x={n * 7} y={-8} width={10} height={44} />
        ))}
      </g>
    </svg>
  );
}

export const GitHub = () => (
  <Shape name="cat" logo={GITHUB}>
    {EARS.map(({ d, from }) => (
      <path key={d} className="hl-ear" d={d} style={{ transformOrigin: from }} />
    ))}
  </Shape>
);

export const LinkedIn = () => (
  <Shape name="bubble" logo={LINKEDIN}>
    <path d={TAIL} />
  </Shape>
);
