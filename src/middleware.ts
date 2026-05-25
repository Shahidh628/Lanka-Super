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
  const isPublicHome = path === "/" || path === "/shop" || path.startsWith("/shop/") ||
                       path === "/about" || path === "/contact" || path === "/faq";

  if (!session) {
    if (isCustomerArea || isAdminArea || isDeliveryArea)
      return NextResponse.redirect(new URL("/login", nextUrl));
    return NextResponse.next();
  }

  const role = session.user?.role;

  if (isAuthPage) {
    const dest = role === "ADMIN" ? "/admin" : role === "DELIVERY_PARTNER" ? "/delivery" : "/customer";
    return NextResponse.redirect(new URL(dest, nextUrl));
  }

  if (isPublicHome && (role === "ADMIN" || role === "DELIVERY_PARTNER")) {
    const dest = role === "ADMIN" ? "/admin" : "/delivery";
    return NextResponse.redirect(new URL(dest, nextUrl));
  }

  if (isAdminArea && role !== "ADMIN") return NextResponse.redirect(new URL("/login", nextUrl));
  if (isDeliveryArea && role !== "DELIVERY_PARTNER") return NextResponse.redirect(new URL("/login", nextUrl));
  if (isCustomerArea && role !== "CUSTOMER") return NextResponse.redirect(new URL("/login", nextUrl));

  return NextResponse.next();
});

export const config = {
  matcher: ["/", "/shop/:path*", "/about", "/contact", "/faq",
            "/customer/:path*", "/admin/:path*", "/delivery/:path*",
            "/login", "/register"],
};