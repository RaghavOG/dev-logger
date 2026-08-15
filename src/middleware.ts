import { NextResponse } from "next/server";
import { auth } from "@/auth";

export const middleware = auth((req) => {
  const { pathname } = req.nextUrl;
  const session = req.auth;
  const userRole = session?.user?.role;

  // Protect Admin UI: Only ADMIN or SUPER_ADMIN can access
  if (pathname.startsWith("/admin")) {
    if (!session) {
      const signInUrl = new URL("/signin", req.nextUrl.origin);
      signInUrl.searchParams.set("callbackUrl", pathname);
      return NextResponse.redirect(signInUrl);
    }
    if (userRole !== "ADMIN" && userRole !== "SUPER_ADMIN") {
      return NextResponse.redirect(new URL("/today", req.nextUrl.origin));
    }
  }

  // Protect App Routes: Redirect unauthenticated visitors to /signin
  const protectedPrefixes = [
    "/today",
    "/dashboard",
    "/standup",
    "/appraisal",
    "/stats",
    "/graph",
    "/ask",
    "/search",
    "/work",
    "/repos",
    "/mcp",
    "/settings",
  ];

  if (protectedPrefixes.some((prefix) => pathname.startsWith(prefix))) {
    if (!session) {
      const signInUrl = new URL("/signin", req.nextUrl.origin);
      signInUrl.searchParams.set("callbackUrl", pathname);
      return NextResponse.redirect(signInUrl);
    }
  }

  return NextResponse.next();
});

export const config = {
  matcher: [
    /*
     * Match all request paths except for:
     * - api routes (handled independently with dual JWT/API Key auth)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico, favicon.svg, apple-icon.png, icon.svg
     * - signin page
     */
    "/((?!api|_next/static|_next/image|favicon.ico|favicon.svg|apple-icon|icon.svg|signin).*)",
  ],
};
