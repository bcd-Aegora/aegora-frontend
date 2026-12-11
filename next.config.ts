import path from "path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  allowedDevOrigins: ["127.0.0.1"],
  // Self-contained server bundle (.next/standalone) for the Docker runtime image.
  output: "standalone",
  experimental: {
    agentUpgrade: "security",
  },
  // Silence incorrect workspace-root inference when a parent lockfile exists.
  outputFileTracingRoot: path.join(__dirname),
};

export default nextConfig;
