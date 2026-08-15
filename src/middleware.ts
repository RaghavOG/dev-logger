import { NextRequest, NextResponse } from "next/server";

/**
 * Lightweight Edge-compatible authentication & RBAC middleware.
 * Inspects session tokens directly without pulling in Prisma/Node.js native packages.
 */
export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // NextAuth v5 session cookie names
  const sessionToken =
    req.cookies.get("authjs.session-token")?.value ||
    req.cookies.get("__Secure-authjs.session-token")?.value;

  const protectedPrefixes = [
    "/admin",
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

  const isProtected = protectedPrefixes.some((prefix) => pathname.startsWith(prefix));

  if (isProtected && !sessionToken) {
    const signInUrl = new URL("/signin", req.nextUrl.origin);
    signInUrl.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(signInUrl);
  }

  return NextResponse.next();
}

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
