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
    unoptimized: true, // Required for static exports with Cloudflare Pages
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**',
      },
    ],
  },
  output: 'export', // Changed from 'standalone' to 'export' for Cloudflare Pages
  // Disable image optimization for Cloudflare Pages
  distDir: '.next', // Specify the build output directory
  trailingSlash: true, // Add trailing slashes to all routes
  poweredByHeader: false,
};

export default nextConfig;
