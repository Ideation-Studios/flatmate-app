import { NextResponse, type NextRequest } from "next/server";
import { ONBOARDED_COOKIE, SESSION_COOKIE } from "@/lib/auth";

// Sends signed-out visitors to /login and new users to the questionnaire.
export function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const signedIn = req.cookies.get(SESSION_COOKIE)?.value === "demo";
  const onboarded = req.cookies.has(ONBOARDED_COOKIE);
  const go = (path: string) => NextResponse.redirect(new URL(path, req.url));

  if (pathname === "/login") return signedIn ? go(onboarded ? "/discover" : "/welcome") : NextResponse.next();
  if (!signedIn) {
    const next = pathname === "/" ? "" : `?next=${encodeURIComponent(pathname + search)}`;
    return go(`/login${next}`);
  }
  if (!onboarded && pathname !== "/welcome") return go("/welcome");
  if (pathname === "/") return go("/discover");
  return NextResponse.next();
}

export const config = {
  matcher: ["/", "/login", "/welcome", "/discover/:path*", "/matches/:path*", "/household/:path*", "/profile/:path*", "/assistant/:path*"],
};
