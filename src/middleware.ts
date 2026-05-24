import { auth } from "@/auth";
import { NextResponse } from "next/server";
export default auth((req) => {
  const { nextUrl } = req;
  const session = req.auth;
  const isAuthPage = nextUrl.pathname === "/login" || nextUrl.pathname === "/register";
  const isCustomerArea = nextUrl.pathname.startsWith("/customer");
  const isAdminArea = nextUrl.pathname.startsWith("/admin");
  const isDeliveryArea = nextUrl.pathname.startsWith("/delivery");
  if (!session) {
    if (isCustomerArea || isAdminArea || isDeliveryArea) return NextResponse.redirect(new URL("/login", nextUrl));
    return NextResponse.next();
  }
  if (isAuthPage) {
    const role = session.user.role;
    const dest = role === "ADMIN" ? "/admin" : role === "DELIVERY_PARTNER" ? "/delivery" : "/customer";
    return NextResponse.redirect(new URL(dest, nextUrl));
  }
  const role = session.user.role;
  if (isAdminArea && role !== "ADMIN") return NextResponse.redirect(new URL("/login", nextUrl));
  if (isDeliveryArea && role !== "DELIVERY_PARTNER") return NextResponse.redirect(new URL("/login", nextUrl));
  if (isCustomerArea && role !== "CUSTOMER") return NextResponse.redirect(new URL("/login", nextUrl));
  return NextResponse.next();
});
export const config = { matcher: ["/customer/:path*", "/admin/:path*", "/delivery/:path*", "/login", "/register"] };
