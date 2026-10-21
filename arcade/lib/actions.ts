"use server";

import { updateTag } from "next/cache";
import { isAdmin } from "./admin";
import { getHidden, setHidden } from "./hidden";

type Result = { ok: true } | { ok: false; error: string };

async function change(next: (ids: string[]) => string[]): Promise<Result> {
  if (!(await isAdmin())) return { ok: false, error: "Not allowed" };
  try {
    await setHidden(next(await getHidden()));
  } catch {
    // Hosted builds (Vercel) have a read-only file system: edit lib/hidden.json locally and redeploy.
    return { ok: false, error: "Can't save on the live site. Hide games locally, then redeploy." };
  }
  updateTag("hidden");
  return { ok: true };
}

export async function hideGame(id: string) {
  return change((ids) => [...ids, id]);
}

export async function unhideGame(id: string) {
  return change((ids) => ids.filter((h) => h !== id));
}
