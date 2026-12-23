import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import type { ReactNode } from "react";
import { guarded, isOwner, PASSWORD_LEAST } from "@/lib/souvenirs/owner";
import { store } from "@/lib/souvenirs/store";
import { enter } from "./actions";
import Kept from "./Kept";
import "@/components/site/souvenir/souvenir.css";

export const metadata: Metadata = { title: "Souvenirs", robots: { index: false, follow: false } };

const Page = ({ children }: { children: ReactNode }) => (
  <main className="mx-auto min-h-screen max-w-5xl px-6 py-16 text-ink-soft">
    <Link href="/" className="rounded-sm underline-offset-4 hover:text-ink hover:underline">
      Back to the site
    </Link>
    <h1 className="mt-6 mb-8 font-title text-3xl font-semibold text-ink">Souvenirs</h1>
    {children}
  </main>
);

/** Jayden's own page: what visitors have left, to let up or take away */
export default async function SouvenirsPage({ searchParams }: PageProps<"/souvenirs">) {
  // never made ahead of time: a build has none of what it goes by
  await connection();
  const missing = [!store && "a database (DATABASE_URL)", !guarded && `a password of at least ${PASSWORD_LEAST} characters (SOUVENIRS_PASSWORD)`].filter((m) => m !== false);
  if (!store || missing.length)
    return (
      <Page>
        <p>This isn&apos;t set up yet. In the project&apos;s settings on Vercel, it still needs {missing.join(" and ")}, then a redeploy.</p>
      </Page>
    );
  if (!(await isOwner()))
    return (
      <Page>
        <form action={enter} className="flex max-w-sm flex-col gap-3">
          <label htmlFor="password">Password</label>
          <input
            id="password"
            name="password"
            type="password"
            required
            autoFocus
            autoComplete="current-password"
            className="rounded border border-line bg-card px-3 py-2 text-ink outline-none focus:border-[var(--glow)]"
          />
          {"wrong" in (await searchParams) && (
            <p role="alert" className="text-[var(--glow)]">
              That&apos;s not it.
            </p>
          )}
          <button type="submit" className="cursor-pointer self-start rounded bg-[var(--glow)] px-4 py-2 font-semibold text-[#17171b] hover:bg-[var(--glow-pale)]">
            Sign in
          </button>
        </form>
      </Page>
    );
  return (
    <Page>
      <Kept all={await store.all()} />
    </Page>
  );
}
