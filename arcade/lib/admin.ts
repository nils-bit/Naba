import { cookies } from "next/headers";

export const ADMIN_COOKIE = "arcade_admin";

/** The site owner: anyone in local dev, or whoever holds the ADMIN_KEY cookie in production. */
export async function isAdmin(): Promise<boolean> {
  const key = process.env.ADMIN_KEY;
  if (!key) return process.env.NODE_ENV === "development";
  const jar = await cookies();
  return jar.get(ADMIN_COOKIE)?.value === key;
}
