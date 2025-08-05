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
    domains: ['*'],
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
  basePath: '',
  assetPrefix: '',
  poweredByHeader: false,
  
  // Webpack configuration for static assets
  webpack: (config) => {
    config.module.rules.push({
      test: /\.(png|jpg|jpeg|gif|webp|avif|ico|svg|mp4)$/i,
      type: 'asset/resource',
    });
    return config;
  },
};

export default nextConfig;
