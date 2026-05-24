import type { Metadata } from "next";
import "./globals.css";
import AuthSessionProvider from "@/components/SessionProvider";
export const metadata: Metadata = { title: "Smart Grocery Delivery", description: "AI-powered grocery delivery with live tracking" };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (<html lang="en"><body className="antialiased"><AuthSessionProvider>{children}</AuthSessionProvider></body></html>);
}
