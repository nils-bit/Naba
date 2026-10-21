import { NextResponse, type NextRequest } from "next/server";
import { ADMIN_COOKIE } from "@/lib/admin";

/** Visit /admin?key=YOUR_ADMIN_KEY once to unlock owner mode on a deployed site. */
export function GET(req: NextRequest) {
  const key = req.nextUrl.searchParams.get("key") ?? "";
  const res = NextResponse.redirect(new URL("/", req.url));
  if (process.env.ADMIN_KEY && key === process.env.ADMIN_KEY) {
    res.cookies.set(ADMIN_COOKIE, key, { httpOnly: true, sameSite: "lax", secure: true, maxAge: 60 * 60 * 24 * 365, path: "/" });
  }
  return res;
}
