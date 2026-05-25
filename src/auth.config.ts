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