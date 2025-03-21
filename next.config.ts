import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  eslint: {
    // This setting will ignore ESLint errors during build
    ignoreDuringBuilds: true,
  },
  typescript: {
    // This setting will ignore TypeScript errors during build
    ignoreBuildErrors: true,
  },
  images: {
    domains: [],
    // Configure domains if needed for image optimization
  },
};

export default nextConfig;
