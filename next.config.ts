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
    unoptimized: true, // Required for Cloudflare Pages
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**',
      },
    ],
  },
  distDir: '.next',
  trailingSlash: false,
  poweredByHeader: false,
};

export default nextConfig;
