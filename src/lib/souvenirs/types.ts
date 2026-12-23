/**
 * What a visitor can leave beside the page's sign-off
 * (`components/site/souvenir`), and the rules for it. The form and the API
 * both go by `parse`, so neither lets through what the other wouldn't.
 */

export const KINDS = ["note", "photo"] as const;
export type Kind = (typeof KINDS)[number];

/** what's sent: `data` is a portrait's pixels, a figure each, row by row
 *  (`PHOTO`) */
export type Draft = { kind: Kind; name: string; message: string; data: string };
/** what's kept: `at` is the server's clock, ISO */
export type Souvenir = Draft & { id: string; at: string };
/** `up` once it's there for everyone to see */
export type Kept = Souvenir & { up: boolean };

export const NAME_MAX = 20;
export const MESSAGE_MAX = 100;

/** a portrait: `side` pixels square, each 0 (darkest) to `inks` */
export const PHOTO = { side: 40, inks: 6 } as const;

/** one line of text: no control characters, or the marks that turn the
 *  writing round them back to front */
const tidy = (v: unknown) =>
  typeof v === "string"
    ? v
        .normalize("NFC")
        .replace(/[\p{Cc}\u200b\u200e\u200f\u2028-\u202e\u2060-\u206f\ufeff]/gu, " ")
        .replace(/\s+/g, " ")
        .trim()
    : "";
export const lengthOf = (s: string) => [...s].length;

const isPortrait = (data: string) =>
  data.length === PHOTO.side ** 2 && [...data].every((c) => c >= "0" && c <= String(PHOTO.inks));

/** a draft fit to keep, or what's wrong with it, to tell the visitor */
export function parse(input: unknown): Draft | string {
  if (typeof input !== "object" || input === null) return "That didn't come through.";
  const raw = input as Record<string, unknown>;
  const kind = KINDS.find((k) => k === raw.kind);
  if (!kind) return "That didn't come through.";
  const name = tidy(raw.name);
  const message = tidy(raw.message);
  const data = typeof raw.data === "string" ? raw.data : "";
  // in the order the forms ask, so what's wrong first is what's said
  if (kind === "photo") {
    if (!isPortrait(data)) return "Take a photo first.";
  } else {
    if (data) return "That didn't come through.";
    if (!message) return "Write something first.";
  }
  if (lengthOf(message) > MESSAGE_MAX) return `Keep it to ${MESSAGE_MAX} letters.`;
  if (!name) return "Add your name.";
  if (lengthOf(name) > NAME_MAX) return `Keep the name to ${NAME_MAX} letters.`;
  return { kind, name, message, data };
}
