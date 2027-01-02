import { existsSync } from "node:fs";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // The first page shows the pages that are in this build: .vercelignore can hold some back.
  env: { PAGES: ["sign-in", "forgot-password", "order-updates"].filter((page) => existsSync(`app/${page}/page.tsx`)).join() },
  headers: async () => [
    {
      source: "/:path*",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "X-Frame-Options", value: "DENY" },
        // Nothing goes to other sites. "no-referrer" would hide our own forms from the server too, and it then refuses them.
        { key: "Referrer-Policy", value: "same-origin" },
      ],
    },
  ],
};

export default nextConfig;
