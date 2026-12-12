import { NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";

const PROTECTED_PREFIXES = [
  "/admin",
  "/today",
  "/dashboard",
  "/standup",
  "/appraisal",
  "/stats",
  "/graph",
  "/ask",
  "/refine",
  "/search",
  "/work",
  "/repos",
  "/mcp",
  "/settings",
];

/**
 * Edge-compatible authentication & RBAC middleware.
 * Verifies the NextAuth JWT signature/expiry and enforces /admin RBAC at the edge.
 */
export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  const isProtected = PROTECTED_PREFIXES.some((prefix) => pathname.startsWith(prefix));
  if (!isProtected) {
    return NextResponse.next();
  }

  const secret = process.env.AUTH_SECRET;
  const sessionCookie =
    req.cookies.get("authjs.session-token")?.value ||
    req.cookies.get("__Secure-authjs.session-token")?.value;

  const signInUrl = new URL("/signin", req.nextUrl.origin);
  signInUrl.searchParams.set("callbackUrl", pathname);

  if (!sessionCookie) {
    return NextResponse.redirect(signInUrl);
  }

  if (secret) {
    const token = await getToken({
      req,
      secret,
      secureCookie: Boolean(req.cookies.get("__Secure-authjs.session-token")?.value),
    });

    if (!token?.sub) {
      return NextResponse.redirect(signInUrl);
    }

    if (pathname.startsWith("/admin")) {
      const role = token.role as string | undefined;
      if (role !== "ADMIN" && role !== "SUPER_ADMIN") {
        return NextResponse.redirect(new URL("/today", req.nextUrl.origin));
      }
    }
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
