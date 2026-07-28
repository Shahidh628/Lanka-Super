import NextAuth from "next-auth";
import { NextResponse } from "next/server";
import { authConfig } from "./auth.config";

const { auth } = NextAuth(authConfig);

export default auth((req) => {
  const { nextUrl } = req;
  const session = req.auth;
  const path = nextUrl.pathname;

  const isAuthPage = path === "/login" || path === "/register";
  const isCustomerArea = path.startsWith("/customer");
  const isAdminArea = path.startsWith("/admin");
  const isDeliveryArea = path.startsWith("/delivery");
  const isProtectedArea = isCustomerArea || isAdminArea || isDeliveryArea;
  const isPublicHome = path === "/" || path === "/shop" || path.startsWith("/shop/") ||
                       path === "/about" || path === "/contact" || path === "/faq";

  // NOT LOGGED IN
  if (!session) {
    // Trying to access protected area -> send to login
    if (isProtectedArea) {
      return NextResponse.redirect(new URL("/login", nextUrl));
    }
    // Public pages allowed
    return NextResponse.next();
  }

  // LOGGED IN
  const role = session.user?.role;

  // On auth page when already logged in -> go to dashboard
  if (isAuthPage) {
    const dest = role === "ADMIN" ? "/admin" : role === "DELIVERY_PARTNER" ? "/delivery" : "/customer";
    return NextResponse.redirect(new URL(dest, nextUrl));
  }

  // Admin or Delivery accessing public/customer area -> redirect to their dashboard
  // BUT ONLY for actual public home, not customer area
  if (isPublicHome && (role === "ADMIN" || role === "DELIVERY_PARTNER")) {
    const dest = role === "ADMIN" ? "/admin" : "/delivery";
    return NextResponse.redirect(new URL(dest, nextUrl));
  }

  // Strict role-based access (block cross-role access)
  if (isAdminArea && role !== "ADMIN") {
    // Don't redirect to login (causes loop), redirect to home instead
    return NextResponse.redirect(new URL("/", nextUrl));
  }
  if (isDeliveryArea && role !== "DELIVERY_PARTNER") {
    return NextResponse.redirect(new URL("/", nextUrl));
  }
  if (isCustomerArea && role !== "CUSTOMER") {
    // Send admin/delivery to their own dashboard, not /
    const dest = role === "ADMIN" ? "/admin" : role === "DELIVERY_PARTNER" ? "/delivery" : "/";
    return NextResponse.redirect(new URL(dest, nextUrl));
  }

  return NextResponse.next();
});

export const config = {
  matcher: ["/", "/shop/:path*", "/about", "/contact", "/faq",
            "/customer/:path*", "/admin/:path*", "/delivery/:path*",
            "/login", "/register"],
};