import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

/**
 * Whether it's Jayden: signed in at `/souvenirs` with `SOUVENIRS_PASSWORD`,
 * which leaves a cookie only that password could have made (so a new password
 * signs everyone out). While developing without one, it's always Jayden.
 */
const COOKIE = "souvenirs-owner";
const DAYS = 90;
/** a shorter one could be guessed at until it's right */
export const PASSWORD_LEAST = 12;

const password = process.env.SOUVENIRS_PASSWORD ?? "";
const open = process.env.NODE_ENV === "development" && !password;
/** there's a password, and it's long enough */
export const guarded = open || password.length >= PASSWORD_LEAST;

const sign = (what: string) => createHmac("sha256", password).update(what).digest("hex");
const same = (a: string, b: string) => {
  const [x, y] = [Buffer.from(sign(a)), Buffer.from(sign(b))];
  return timingSafeEqual(x, y);
};

export async function isOwner() {
  if (open) return true;
  if (!guarded) return false;
  const got = (await cookies()).get(COOKIE)?.value;
  return !!got && same(got, sign("owner"));
}

/** whether that was the password; if so, they're signed in */
export async function signIn(tried: string) {
  if (open || !guarded || !same(tried, password)) return false;
  (await cookies()).set(COOKIE, sign("owner"), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    maxAge: DAYS * 86_400,
    path: "/",
  });
  return true;
}

/** a visitor's address, as something that can only be told apart from others:
 *  never the address itself */
export const markOf = (address: string) =>
  createHmac("sha256", password || process.env.DATABASE_URL || "souvenirs").update(`visitor ${address}`).digest("hex").slice(0, 32);
