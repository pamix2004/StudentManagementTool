import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The dev server only serves its JavaScript to localhost by default.
  // This lets other devices on the local network open the app at this address while running "npm run dev".
  allowedDevOrigins: ["10.10.10.167"],
  experimental: {
    agentFeedback: true,
    authInterrupts: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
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
