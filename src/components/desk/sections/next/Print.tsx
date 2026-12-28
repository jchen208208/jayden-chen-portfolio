import Image, { type StaticImageData } from "next/image";

/** One of the roll's photos, as a print: grey till it's been got to
 *  (`data-seen`, on anything it's in) or it's hovered, and its name under it. */
export function Print({ label, image, sizes = "24rem", named = true }: { label: string; image: StaticImageData; sizes?: string; named?: boolean }) {
  return (
    <figure className="next-print">
      <span className="next-photo">
        <Image src={image} alt={label} fill sizes={sizes} className="object-cover" />
      </span>
      {named && <figcaption>{label}</figcaption>}
    </figure>
  );
}
