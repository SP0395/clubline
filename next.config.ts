import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // `bun run pages` builds into .next-pages so a running dev server keeps .next.
  distDir: process.env.NEXT_DIST_DIR ?? ".next",
  images: {
    remotePatterns: [{ protocol: "https", hostname: "images.unsplash.com" }],
  },
};

export default nextConfig;
