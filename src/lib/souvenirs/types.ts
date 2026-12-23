/**
 * What a visitor can leave beside the page's sign-off
 * (`components/site/souvenir`), and the rules for it. The form and the API
 * both go by `parse`, so neither lets through what the other wouldn't.
 */

export const KINDS = ["note", "part", "print", "commit", "ball", "photo"] as const;
export type Kind = (typeof KINDS)[number];

/** what's sent: `data` is the part picked, or a picture's pixels, a figure
 *  each, row by row (`PRINT`, `PHOTO`) */
export type Draft = { kind: Kind; name: string; message: string; data: string };
/** what's kept: `at` is the server's clock, ISO */
export type Souvenir = Draft & { id: string; at: string };

export const NAME_MAX = 20;
export const MESSAGE_MAX = 100;

export const PARTS = ["led", "chip", "resistor", "capacitor", "button"] as const;
export type Part = (typeof PARTS)[number];

/** a drawing to print: `side` pixels square, each 0 (nothing) to `inks` */
export const PRINT = { side: 14, inks: 3 } as const;
/** a portrait: each pixel 0 (darkest) to `inks` */
export const PHOTO = { side: 40, inks: 6 } as const;

/** the kinds that are nothing without a message */
export const NEEDS_MESSAGE: readonly Kind[] = ["note", "commit"];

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

const picture = (data: string, { side, inks }: { side: number; inks: number }) =>
  data.length === side * side && [...data].every((c) => c >= "0" && c <= String(inks));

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
  if (kind === "part") {
    if (!PARTS.some((p) => p === data)) return "Pick a part.";
  } else if (kind === "print") {
    if (!picture(data, PRINT) || !/[1-9]/.test(data)) return "Draw something first.";
  } else if (kind === "photo") {
    if (!picture(data, PHOTO)) return "Take a photo first.";
  } else if (data) return "That didn't come through.";
  if (!message && NEEDS_MESSAGE.includes(kind)) return "Write something first.";
  if (lengthOf(message) > MESSAGE_MAX) return `Keep it to ${MESSAGE_MAX} letters.`;
  if (!name) return "Add your name.";
  if (lengthOf(name) > NAME_MAX) return `Keep the name to ${NAME_MAX} letters.`;
  return { kind, name, message, data };
}
