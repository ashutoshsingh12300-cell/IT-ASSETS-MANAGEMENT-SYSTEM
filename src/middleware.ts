import { withAuth } from "next-auth/middleware";
import { NextResponse } from "next/server";

export default withAuth(
  function middleware(req) {
    const token = req.nextauth.token;
    const pathname = req.nextUrl.pathname;
    const role = token?.role;

    // (2) Enforce password change: redirect every request except /account/password, /api/auth/* and /_next/* to /account/password
    if (token?.mustChangePassword) {
      if (
        !pathname.startsWith("/account/password") &&
        !pathname.startsWith("/api/auth") &&
        !pathname.startsWith("/_next")
      ) {
        return NextResponse.redirect(new URL("/account/password", req.url));
      }
    }

    // Admin-only routes
    if (
      (pathname.startsWith("/admin") || pathname.startsWith("/departments")) &&
      role !== "ADMIN"
    ) {
      return NextResponse.redirect(new URL("/dashboard", req.url));
    }

    // Assets management list page is restricted to Admin and IT Manager.
    // /assets/[assetTag] is open to authenticated users (page enforces custody scope).
    if (pathname === "/assets" && role !== "ADMIN" && role !== "IT_MANAGER") {
      return NextResponse.redirect(new URL("/dashboard", req.url));
    }

    // IT Manager and Admin-only routes
    if (
      (pathname.startsWith("/licenses") ||
        pathname.startsWith("/maintenance") ||
        pathname.startsWith("/audit") ||
        pathname.startsWith("/vendors") ||
        pathname.startsWith("/users")) &&
      role !== "ADMIN" &&
      role !== "IT_MANAGER"
    ) {
      // Employees are redirected to their personalized dashboard
      return NextResponse.redirect(new URL("/dashboard", req.url));
    }

    return NextResponse.next();
  },
  {
    callbacks: {
      authorized: ({ token, req }) => {
        const pathname = req.nextUrl.pathname;
        // Public paths
        if (
          pathname === "/login" ||
          pathname.startsWith("/api/auth") ||
          pathname.startsWith("/_next") ||
          pathname === "/favicon.ico"
        ) {
          return true;
        }
        // Protected paths require valid session token with id
        return !!token?.id;
      },
    },
    pages: {
      signIn: "/login",
    },
  }
);

export const config = {
  matcher: [
    "/",
    "/dashboard/:path*",
    "/assets/:path*",
    "/licenses/:path*",
    "/users/:path*",
    "/account/:path*",
    "/maintenance/:path*",
    "/audit/:path*",
    "/departments/:path*",
    "/vendors/:path*",
    "/admin/:path*",
    "/login",
  ],
};
