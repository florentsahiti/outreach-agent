import { getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";

// Runs before every matched request. This is only a quick, optimistic check: it looks for the
// session cookie but doesn't hit the database. The real check is getCurrentUser() in src/lib/session.ts.
//
// It only redirects logged-out users TO /login, never logged-in users AWAY from it: a cookie can
// exist but be expired or invalid, and bouncing those users from /login back to the app (which then
// sends them to /login again) would loop forever.
export function proxy(request: NextRequest) {
  if (!getSessionCookie(request)) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  return NextResponse.next();
}

export const config = {
  // Logged-in pages only. /login, the home page, /api and static files are not matched.
  matcher: ["/search/:path*", "/leads/:path*", "/admin/:path*"],
};
