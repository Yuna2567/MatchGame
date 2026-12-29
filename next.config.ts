import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // The match game used to live at "/", so challenge links already shared
  // point there. "/" is now the game list; send those links on to the game.
  async redirects() {
    return [{ source: "/", has: [{ type: "query", key: "c" }], destination: "/match", permanent: false }];
  },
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
