import { cacheTag } from "next/cache";
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

const FILE = join(process.cwd(), "lib", "hidden.json");

/** Ids of games the owner has hidden. Lives in lib/hidden.json so it ships with the site. */
export async function getHidden(): Promise<string[]> {
  "use cache";
  cacheTag("hidden");
  try {
    const data = JSON.parse(await readFile(FILE, "utf8")) as unknown;
    return Array.isArray(data) ? data.map(String) : [];
  } catch {
    return [];
  }
}

export async function setHidden(ids: string[]) {
  await writeFile(FILE, JSON.stringify([...new Set(ids)].sort(), null, 2) + "\n");
}
