import { randomUUID } from "node:crypto";
import { readFile, rename, writeFile } from "node:fs/promises";
import { neon } from "@neondatabase/serverless";
import { KINDS, type Draft, type Kept, type Souvenir } from "./types";

/**
 * Where souvenirs are kept: a Postgres database (Neon, which Vercel sets
 * `DATABASE_URL` for), and without one, while developing, a file on this
 * computer (`.souvenirs.json`, not in git). Only what Jayden's let up
 * (`/souvenirs`) is shown to anyone else.
 */
type Store = {
  /** newest first */
  all(): Promise<Kept[]>;
  add(draft: Draft, up: boolean, who: string | null): Promise<Souvenir>;
  letUp(id: string): Promise<void>;
  remove(id: string): Promise<void>;
  /** how many `who` has left in the last hour, and how many are waiting */
  counts(who: string): Promise<{ lately: number; waiting: number }>;
};

/* ── the database ──────────────────────────────────────────────────────────── */

type Row = Draft & { id: string; at: Date | string; up: boolean };
const kept = ({ id, at, kind, name, message, data, up }: Row): Kept => ({ id, at: new Date(at).toISOString(), kind, name, message, data, up });

function database(url: string): Store {
  const sql = neon(url);
  /** made the first time it's needed; tried again if that didn't work */
  let made: Promise<unknown> | null = null;
  const ready = () =>
    (made ??= sql`
      create table if not exists souvenirs (
        id uuid primary key default gen_random_uuid(),
        at timestamptz not null default now(),
        kind text not null,
        name text not null,
        message text not null,
        data text not null,
        up boolean not null default false,
        who text
      )`.catch((e: unknown) => {
      made = null;
      throw e;
    }));
  return {
    async all() {
      await ready();
      return ((await sql`select id, at, kind, name, message, data, up from souvenirs order by at desc`) as Row[]).map(kept);
    },
    async add({ kind, name, message, data }, up, who) {
      await ready();
      const [, [row]] = await sql.transaction([
        // who it was is only for the limits, so it's not kept past a day
        sql`update souvenirs set who = null where who is not null and at < now() - interval '1 day'`,
        sql`insert into souvenirs (kind, name, message, data, up, who) values (${kind}, ${name}, ${message}, ${data}, ${up}, ${who}) returning id, at, kind, name, message, data, up`,
      ]);
      return kept(row as Row);
    },
    async letUp(id) {
      await ready();
      await sql`update souvenirs set up = true where id = ${id}`;
    },
    async remove(id) {
      await ready();
      await sql`delete from souvenirs where id = ${id}`;
    },
    async counts(who) {
      await ready();
      const [row] = await sql`
        select
          count(*) filter (where who = ${who} and at > now() - interval '1 hour')::int as lately,
          count(*) filter (where not up)::int as waiting
        from souvenirs`;
      return row as { lately: number; waiting: number };
    },
  };
}

/* ── the file ──────────────────────────────────────────────────────────────── */

type Filed = Souvenir & { up?: boolean; who?: string | null };

function file(path: string): Store {
  const read = async (): Promise<Filed[]> => {
    try {
      return JSON.parse(await readFile(path, "utf8")) as Filed[];
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code === "ENOENT") return [];
      throw e;
    }
  };
  /** changes wait their turn, so two at once can't lose one */
  let turn: Promise<unknown> = Promise.resolve();
  const change = (to: (all: Filed[]) => Filed[]) => {
    const next = turn.then(async () => {
      // written beside it, then swapped in, so a crash can't leave half a file
      await writeFile(`${path}.new`, JSON.stringify(to(await read()), null, 1));
      await rename(`${path}.new`, path);
    });
    turn = next.catch(() => {});
    return next;
  };
  return {
    // it still has some from designs that are gone
    all: async () => (await read()).filter((s) => KINDS.includes(s.kind)).map((s) => kept({ ...s, up: !!s.up })).reverse(),
    async add(draft, up, who) {
      const made = { ...draft, id: randomUUID(), at: new Date().toISOString(), up, who };
      await change((all) => [...all, made]);
      return kept(made);
    },
    letUp: (id) => change((all) => all.map((s) => (s.id === id ? { ...s, up: true } : s))),
    remove: (id) => change((all) => all.filter((s) => s.id !== id)),
    async counts(who) {
      const all = await read();
      const hourAgo = Date.now() - 3_600_000;
      return { lately: all.filter((s) => s.who === who && Date.parse(s.at) > hourAgo).length, waiting: all.filter((s) => !s.up).length };
    },
  };
}

/** null where there's nowhere to keep them: live, before there's a database */
export const store: Store | null = process.env.DATABASE_URL
  ? database(process.env.DATABASE_URL)
  : process.env.NODE_ENV === "development"
    ? file(".souvenirs.json")
    : null;
