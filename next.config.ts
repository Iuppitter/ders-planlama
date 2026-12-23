import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Next.js'in repoya AGENTS.md dosyası üretmesini kapatır.
  agentRules: false,
  experimental: { agentUpgrade: false },
};

export default nextConfig;
