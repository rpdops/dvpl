import type { NextConfig } from "next";

const config: NextConfig = {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
  reactStrictMode: true,
  // keep Next from writing AGENTS.md / upgrade notes into the project
  agentRules: false,
  experimental: { agentUpgrade: false },
};

export default config;
