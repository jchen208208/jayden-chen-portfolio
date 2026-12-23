"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { isOwner, signIn } from "@/lib/souvenirs/owner";
import { store } from "@/lib/souvenirs/store";

const ID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

/** anyone can call these, so each checks who it is itself */
async function kept(id: string) {
  if (!(await isOwner())) redirect("/souvenirs");
  if (!store || typeof id !== "string" || !ID.test(id)) throw new Error("No such souvenir");
  return store;
}

export async function enter(form: FormData) {
  const right = await signIn(String(form.get("password") ?? ""));
  redirect(right ? "/souvenirs" : "/souvenirs?wrong");
}

export async function letUp(id: string) {
  await (await kept(id)).letUp(id);
  refresh();
}

export async function remove(id: string) {
  await (await kept(id)).remove(id);
  refresh();
}
