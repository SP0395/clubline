import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // `bun run pages` builds into .next-pages so a running dev server keeps .next.
  distDir: process.env.NEXT_DIST_DIR ?? ".next",
  // The Pages snapshot is served under /clubline, so its chunks and CSS must be
  // requested from there rather than the domain root. (No basePath: Next would
  // prepend it to already-prefixed snapshot links on the client.)
  assetPrefix: process.env.NEXT_ASSET_PREFIX || undefined,
  images: {
    remotePatterns: [{ protocol: "https", hostname: "images.unsplash.com" }],
  },
};

export default nextConfig;
