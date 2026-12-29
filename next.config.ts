import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The Dockerfile sets this to get a small, self-contained server.
  output: process.env.BUILD_STANDALONE ? "standalone" : undefined,
  // cacheComponents is left off on purpose: it keeps recently visited pages
  // mounted but hidden, and these pages can hold revealed secrets.
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
