import path from "path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Silence incorrect workspace-root inference when a parent lockfile exists.
  outputFileTracingRoot: path.join(__dirname),
};

export default nextConfig;
