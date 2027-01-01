import type { NextConfig } from "next";

const nextConfig: NextConfig = {

  output:
    process.env.DOCKER_BUILD === "true"
      ? "standalone"
      : undefined,

  allowedDevOrigins: ["192.168.0.175"],

  experimental: {
    agentFeedback: true,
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