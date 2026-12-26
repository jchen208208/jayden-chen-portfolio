"use client";

import Image, { type StaticImageData } from "next/image";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
  type ReactNode,
} from "react";
import { Lightbox } from "./Lightbox";

/** a second click is only offered when it shows at least this much more… */
const CLOSER_MIN = 1.25;
/** …and never goes further in than this */
const CLOSER_MAX = 3;

/**
 * A picture on a project's or a role's page that opens over the page, as big
 * as the screen allows, when it's clicked. It's either wrapped round the
 * picture (`FigureList`) or, with no `children`, laid over one that's drawn
 * some other way (the picture at the top of the page).
 */
export function ZoomButton({
  image,
  alt,
  caption,
  className = "",
  children,
}: {
  image: StaticImageData;
  alt: string;
  /** the line under the picture once it's open */
  caption?: string;
  className?: string;
  children?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);

  return (
    <>
      <button
        type="button"
        className={`zoom-button ${children ? "" : "zoom-cover"} ${className}`}
        onClick={() => setOpen(true)}
        aria-label={`View full size: ${alt}`}
      >
        {children}
      </button>
      {open && (
        <Lightbox label={alt} onClose={close} className="lightbox-fit">
          <OpenPicture image={image} alt={alt} caption={caption} />
        </Lightbox>
      )}
    </>
  );
}

/**
 * The open picture, whole. Where the file has more in it than the screen is
 * showing, a click goes in to its real size at that spot, the rest of it
 * follows the mouse, and another click comes back out. (A touch screen has
 * its own pinch for that, so there a tap just closes it, as a click does on a
 * picture with nothing more to show.)
 */
function OpenPicture({ image, alt, caption }: { image: StaticImageData; alt: string; caption?: string }) {
  const frame = useRef<HTMLDivElement>(null);
  /** how far in a click goes, 1 when there's nothing more to see */
  const [closest, setClosest] = useState(1);
  const [closer, setCloser] = useState(false);

  useEffect(() => {
    const el = frame.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      const more = image.width / entry.contentRect.width;
      const canFollow = window.matchMedia("(hover: hover)").matches;
      setClosest(canFollow && more >= CLOSER_MIN ? Math.min(more, CLOSER_MAX) : 1);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [image]);

  /** the spot under the mouse is the one that stays put as it grows, so
   *  crossing the frame crosses the whole picture */
  const aim = (e: MouseEvent) => {
    const el = frame.current;
    if (!el) return;
    const box = el.getBoundingClientRect();
    const share = (v: number) => `${Math.min(1, Math.max(0, v)) * 100}%`;
    el.style.setProperty(
      "--at",
      `${share((e.clientX - box.left) / box.width)} ${share((e.clientY - box.top) / box.height)}`,
    );
  };

  const zoomed = closer && closest > 1;

  return (
    <>
      <div className="lightbox-area">
        <div
          ref={frame}
          className="lightbox-frame"
          style={{ "--ratio": image.width / image.height, "--native": image.width } as CSSProperties}
          onMouseMove={zoomed ? aim : undefined}
          onClick={(e) => {
            if (closest === 1) return; // on to the lightbox, which closes
            e.stopPropagation();
            if (!zoomed) aim(e);
            setCloser(!zoomed);
          }}
        >
          <Image
            src={image}
            alt={alt}
            loading="eager"
            placeholder="blur"
            // the full file is only fetched once it's gone in to
            sizes={zoomed ? `${image.width}px` : "100vw"}
            className="lightbox-image"
            style={{
              scale: zoomed ? closest : 1,
              cursor: closest > 1 && !zoomed ? "zoom-in" : "zoom-out",
            }}
          />
        </div>
      </div>
      {caption && (
        <p className="lightbox-caption font-mono" data-hidden={zoomed || undefined}>
          {caption}
        </p>
      )}
    </>
  );
}
