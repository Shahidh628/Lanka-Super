import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  // Needed when the dev server is accessed through an ngrok tunnel (or any host other
  // than localhost) - without this, Next.js's dev-mode cross-origin protection silently
  // blocks POST requests (including the ones NextAuth's credentials login makes) that
  // come in on an origin other than localhost, which looks exactly like "login just
  // doesn't do anything." Add any future tunnel hostnames here too.
  allowedDevOrigins: ["script-repacking-tightwad.ngrok-free.dev"],
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "**" },
    ],
  },
};

export default nextConfig;