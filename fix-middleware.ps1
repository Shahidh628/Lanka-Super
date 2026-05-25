$ErrorActionPreference = "Stop"
$root = $PSScriptRoot
if (-not $root) { $root = (Get-Location).Path }

Write-Host "`n=== Fix middleware size for Vercel ===" -ForegroundColor Cyan

$utf8NoBom = New-Object System.Text.UTF8Encoding($false)

function Save-File {
    param([string]$Relative, [string]$Content)
    $full = Join-Path $root $Relative
    $dir = Split-Path -Parent $full
    if (-not (Test-Path -LiteralPath $dir)) {
        New-Item -ItemType Directory -Path $dir -Force | Out-Null
    }
    [System.IO.File]::WriteAllText($full, $Content, $script:utf8NoBom)
    Write-Host "  OK $Relative" -ForegroundColor Green
}
$script:utf8NoBom = $utf8NoBom

# ===== Create lightweight auth.config.ts for middleware =====
$authConfig = @'
import type { NextAuthConfig } from "next-auth";

export const authConfig = {
  trustHost: true,
  session: { strategy: "jwt" },
  pages: { signIn: "/login" },
  providers: [],
  callbacks: {
    authorized() {
      // We handle authorization in middleware
      return true;
    },
  },
} satisfies NextAuthConfig;
'@
Save-File "src\auth.config.ts" $authConfig

# ===== Rewrite middleware to use lightweight config =====
$middleware = @'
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
'@
Save-File "src\middleware.ts" $middleware

# ===== Rewrite auth.ts to use the shared config + add Prisma logic =====
$auth = @'
import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { prisma } from "./lib/prisma";
import { authConfig } from "./auth.config";

export type Role = "CUSTOMER" | "ADMIN" | "DELIVERY_PARTNER";

export const { handlers, signIn, signOut, auth } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null;
        const user = await prisma.user.findUnique({
          where: { email: credentials.email as string },
        });
        if (!user) return null;
        const ok = await bcrypt.compare(credentials.password as string, user.password);
        if (!ok) return null;
        return {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role as Role,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = (user as { role: Role }).role;
      }
      return token;
    },
    async session({ session, token }) {
      if (token && session.user) {
        session.user.id = token.id as string;
        session.user.role = token.role as Role;
      }
      return session;
    },
  },
});

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      role: Role;
      name?: string | null;
      email?: string | null;
      image?: string | null;
    };
  }
  interface User {
    role: Role;
  }
}
'@
Save-File "src\auth.ts" $auth

Write-Host "`n===========================================" -ForegroundColor Green
Write-Host "  MIDDLEWARE FIX APPLIED!" -ForegroundColor Green
Write-Host "===========================================" -ForegroundColor Green
Write-Host "`nThe middleware no longer imports Prisma" -ForegroundColor Yellow
Write-Host "Should now be under 1 MB on Vercel" -ForegroundColor Yellow

Write-Host "`nNext steps:" -ForegroundColor Cyan
Write-Host "  1. Test locally: npm run dev" -ForegroundColor White
Write-Host "  2. Try logging in (admin@grocery.lk / admin123)" -ForegroundColor White
Write-Host "  3. If local works, commit and push via GitHub Desktop:" -ForegroundColor White
Write-Host "     - Summary: 'Fix middleware size for Vercel edge runtime'" -ForegroundColor White
Write-Host "     - Commit to main" -ForegroundColor White
Write-Host "     - Push origin" -ForegroundColor White
Write-Host "  4. Vercel auto-redeploys" -ForegroundColor White