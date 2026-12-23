import { isOwner, markOf } from "@/lib/souvenirs/owner";
import { store } from "@/lib/souvenirs/store";
import { parse, type Souvenir } from "@/lib/souvenirs/types";

/**
 * What visitors leave beside the sign-off: `GET` for what's up, `POST` to
 * leave one, which waits for Jayden to let it up (`/souvenirs`) unless it's
 * Jayden's own.
 */

/** the most a draft could need: a portrait, a name and a message */
const BIGGEST = 4096;
/** how many anyone can leave in an hour, and how many can be waiting at once */
const HOURLY = 5;
const WAITING = 200;

const no = (error: string, status: number) => Response.json({ error }, { status });
const CLOSED = "This can't be saved right now. Try again later.";

export async function GET() {
  if (!store) return Response.json([]);
  try {
    const up = (await store.all()).filter((s) => s.up).map(({ id, at, kind, name, message, data }): Souvenir => ({ id, at, kind, name, message, data }));
    return Response.json(up, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    console.error("souvenirs: couldn't read them", e);
    return no(CLOSED, 503);
  }
}

export async function POST(request: Request) {
  if (!request.headers.get("content-type")?.startsWith("application/json")) return no("That didn't come through.", 415);
  const text = await request.text();
  if (text.length > BIGGEST) return no("That's too big.", 413);
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return no("That didn't come through.", 400);
  }
  const draft = parse(body);
  if (typeof draft === "string") return no(draft, 400);
  if (!store) return no(CLOSED, 503);
  try {
    const owner = await isOwner();
    // Vercel sets it, whatever the visitor sends
    const who = owner ? null : markOf(request.headers.get("x-real-ip") ?? "nobody");
    if (who) {
      const { lately, waiting } = await store.counts(who);
      if (lately >= HOURLY) return no("That's plenty for now. Come back in an hour.", 429);
      if (waiting >= WAITING) return no("There's a queue right now. Try again another day.", 429);
    }
    const { id, at, kind, name, message, data } = await store.add(draft, owner, who);
    return Response.json({ id, at, kind, name, message, data } satisfies Souvenir, { status: 201 });
  } catch (e) {
    console.error("souvenirs: couldn't keep one", e);
    return no(CLOSED, 503);
  }
}
