import type { Metadata } from "next";
import "./globals.css";
import AuthSessionProvider from "@/components/SessionProvider";
import ToastProvider from "@/components/ToastProvider";

export const metadata: Metadata = {
  title: "Lanka Super - Online Grocery Delivery",
  description: "Fresh groceries delivered to your door with AI-powered budget suggestions and live tracking",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="antialiased">
        <AuthSessionProvider>{children}</AuthSessionProvider>
        <ToastProvider />
      </body>
    </html>
  );
}