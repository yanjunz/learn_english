import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["@electric-sql/pglite"],
  agentRules: false,
  experimental: {
    agentUpgrade: false,
  },
};

export default nextConfig;
