import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // `bun run pages` builds into .next-pages so a running dev server keeps .next.
  distDir: process.env.NEXT_DIST_DIR ?? ".next",
  // The Pages build is published under /clubline, so it is built with that
  // basePath. Links, chunks and router data then agree with the served paths.
  basePath: process.env.NEXT_BASE_PATH || undefined,
  images: {
    remotePatterns: [{ protocol: "https", hostname: "images.unsplash.com" }],
  },
};

export default nextConfig;
