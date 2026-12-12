import { NextResponse, type NextRequest } from "next/server";

// Optimistic gate only (cookie present?). Real authentication/authorisation happens server-side
// in the admin layout and again inside every server action via requireAdminAction().
export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (pathname.startsWith("/admin") && pathname !== "/admin/login" && !req.cookies.get("ss_admin")) {
    return NextResponse.redirect(new URL("/admin/login", req.url));
  }
  return NextResponse.next();
}

export const config = { matcher: ["/admin/:path*"] };
