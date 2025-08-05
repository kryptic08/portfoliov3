import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**',
      },
    ],
  },
  // Enable static export for Cloudflare Pages
  output: 'export',
  trailingSlash: false,
  poweredByHeader: false,
  // Ensure all API routes use Edge Runtime
  experimental: {
    runtime: 'edge',
  },
};

export default nextConfig;
