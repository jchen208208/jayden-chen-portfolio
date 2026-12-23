import { randomUUID } from "node:crypto";
import { readFile, rename, writeFile } from "node:fs/promises";
import { KINDS, type Draft, type Souvenir } from "./types";

/**
 * Where souvenirs are kept. For now that's a file on this computer, for
 * trying it out (`.souvenirs.json`, not in git); before it's live, a database
 * goes behind these same two functions.
 */
const FILE = ".souvenirs.json";

async function all(): Promise<Souvenir[]> {
  let text: string;
  try {
    text = await readFile(FILE, "utf8");
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw e;
  }
  return JSON.parse(text) as Souvenir[];
}

/** newest first; the file still has some from designs that are gone */
export async function list(): Promise<Souvenir[]> {
  return (await all()).filter((s) => KINDS.includes(s.kind)).reverse();
}

/** writes wait their turn, so two at once can't lose one */
let turn: Promise<unknown> = Promise.resolve();

export function add(draft: Draft): Promise<Souvenir> {
  const next = turn.then(async () => {
    const made: Souvenir = { ...draft, id: randomUUID(), at: new Date().toISOString() };
    const kept = [...(await all()), made];
    // written beside it, then swapped in, so a crash can't leave half a file
    await writeFile(`${FILE}.new`, JSON.stringify(kept, null, 1));
    await rename(`${FILE}.new`, FILE);
    return made;
  });
  turn = next.catch(() => {});
  return next;
}
