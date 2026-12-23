import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "export",
  // AGENTS.md is written by hand: stop `next dev` from appending its own blocks.
  agentRules: false,
  experimental: {
    agentUpgrade: false,
  },
  images: {
    unoptimized: true,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
    ],
  },
};

export default nextConfig;
