import { NextResponse } from "next/server";
import { url } from "../../../lib/paths";
import { SIM_COOKIE, isSimKey } from "../../../lib/simUnlock";

export const dynamic = "force-dynamic";

/** ?key=... remembers this device; ?off=1 forgets it. Both land on a clean simulator address. */
export async function GET(req: Request) {
  const u = new URL(req.url);
  const res = NextResponse.redirect(url(u.origin, "/simulator", "?s=average"), 303);
  res.headers.set("cache-control", "no-store");
  const key = u.searchParams.get("key");
  if (u.searchParams.get("off")) res.cookies.set(SIM_COOKIE, "", { path: "/", maxAge: 0 });
  else if (await isSimKey(key)) res.cookies.set(SIM_COOKIE, key!, { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 365 });
  return res;
}
