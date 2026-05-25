$ErrorActionPreference = "Stop"
$root = $PSScriptRoot
if (-not $root) { $root = (Get-Location).Path }

Write-Host "`n=== Rewrite src/auth.ts cleanly ===" -ForegroundColor Cyan

$utf8NoBom = New-Object System.Text.UTF8Encoding($false)

$auth = @'
import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { prisma } from "./lib/prisma";

export type Role = "CUSTOMER" | "ADMIN" | "DELIVERY_PARTNER";

export const { handlers, signIn, signOut, auth } = NextAuth({
  trustHost: true,
  session: { strategy: "jwt" },
  pages: { signIn: "/login" },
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

$authPath = Join-Path $root "src\auth.ts"
[System.IO.File]::WriteAllText($authPath, $auth, $utf8NoBom)
Write-Host "  OK src/auth.ts rewritten" -ForegroundColor Green

Write-Host "`nNext steps:" -ForegroundColor Yellow
Write-Host "  1. Test locally: npm run dev (then visit localhost:3000 and try login)" -ForegroundColor White
Write-Host "  2. If login works, commit and push via GitHub Desktop:" -ForegroundColor White
Write-Host "     - Summary: 'Fix auth.ts type declarations'" -ForegroundColor White
Write-Host "     - Click Commit to main" -ForegroundColor White
Write-Host "     - Click Push origin" -ForegroundColor White
Write-Host "  3. Vercel will auto-redeploy" -ForegroundColor White