import { add, list } from "@/lib/souvenirs/store";
import { KINDS, parse } from "@/lib/souvenirs/types";

/**
 * What visitors leave beside the sign-off: `GET ?kind=note` for what's there,
 * `POST` to leave one. Development only, until a design's picked and there's
 * somewhere to keep them and a way to approve them.
 */
const OPEN = process.env.NODE_ENV === "development";

/** the most a draft could need: a portrait, a name and a message */
const BIGGEST = 4096;

const no = (error: string, status: number) => Response.json({ error }, { status });

export async function GET(request: Request) {
  if (!OPEN) return no("Not found", 404);
  const asked = new URL(request.url).searchParams.get("kind");
  const kind = KINDS.find((k) => k === asked);
  if (!kind) return no("No such kind", 400);
  return Response.json(await list(kind));
}

export async function POST(request: Request) {
  if (!OPEN) return no("Not found", 404);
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
  return Response.json(await add(draft), { status: 201 });
}
