import { NextRequest, NextResponse } from "next/server";
import { ACCESS_COOKIE } from "@/lib/api";

// Fast guard: cookie presence only. The real session check happens in
// app/app/layout.tsx (server) which can also clear a stale cookie.
export function middleware(req: NextRequest) {
  const hasSession = Boolean(req.cookies.get(ACCESS_COOKIE)?.value);
  const { pathname } = req.nextUrl;

  if (pathname.startsWith("/app") && !hasSession) {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    return NextResponse.redirect(url);
  }

  if (pathname === "/login" && hasSession) {
    const url = req.nextUrl.clone();
    url.pathname = "/app";
    url.search = "";
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/app/:path*", "/login"],
};
