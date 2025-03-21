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
    unoptimized: true, // This can help with Cloudflare Pages deployment
    // Configure domains if needed for image optimization
  },
  output: 'standalone', // Creates a standalone build which is better for deployment
  // Disable image optimization for Cloudflare Pages
  experimental: {
    // Any experimental features you need
  },
  // Ensure all exports from pages are proper Next.js page exports
  poweredByHeader: false,
};

export default nextConfig;
