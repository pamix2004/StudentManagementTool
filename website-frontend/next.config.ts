import type { NextConfig } from "next";
import os from "node:os";

// Returns every IPv4 address of this computer in the local network (e.g. 10.10.10.167),
// read when the dev server starts, so the address does not have to be hardcoded.
function getLocalIpAddresses(): string[] {
  const addresses: string[] = [];
  const interfaces = os.networkInterfaces();
  for (const name of Object.keys(interfaces)) {
    const interfaceAddresses = interfaces[name];
    if (interfaceAddresses === undefined) {
      continue;
    }
    for (const address of interfaceAddresses) {
      if (address.family === "IPv4" && !address.internal) {
        addresses.push(address.address);
      }
    }
  }
  return addresses;
}

const nextConfig: NextConfig = {
  // The dev server only serves its JavaScript to localhost by default.
  // This lets other devices on the local network (e.g. a phone opening the activation link) use the app while running "npm run dev".
  allowedDevOrigins: getLocalIpAddresses(),
  experimental: {
    agentFeedback: true,
    authInterrupts: true,
  },
  // Off on purpose: when on, Next.js keeps visited pages alive in the background,
  // so components that copy server data into useState keep showing old data after navigation.
  cacheComponents: false,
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
