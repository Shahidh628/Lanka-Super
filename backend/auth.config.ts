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
    // These MUST live here (not only in auth.ts) because middleware.ts
    // creates its own NextAuth(authConfig) instance without the
    // Credentials provider. Without role on the token/session here,
    // req.auth.user.role is always undefined inside middleware, which
    // breaks every role-based redirect (admins/delivery partners get
    // bounced to "/" instead of their own dashboard).
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = (user as { role: "CUSTOMER" | "ADMIN" | "DELIVERY_PARTNER" }).role;
      }
      return token;
    },
    async session({ session, token }) {
      if (token && session.user) {
        session.user.id = token.id as string;
        session.user.role = token.role as "CUSTOMER" | "ADMIN" | "DELIVERY_PARTNER";
      }
      return session;
    },
  },
} satisfies NextAuthConfig;
