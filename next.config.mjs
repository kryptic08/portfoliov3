/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    // Always set unoptimized to true for static exports
    unoptimized: true,
    domains: ['*'],
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**',
      },
    ],
  },
  // Always use export for Cloudflare Pages
  output: 'export',
  // Disable trailing slashes for better compatibility
  trailingSlash: false,
  basePath: '',
  // Ensure assetPrefix is empty for relative paths
  assetPrefix: '',
  // Improve static file handling
  webpack: (config) => {
    config.module.rules.push({
      test: /\.(png|jpg|jpeg|gif|webp|avif|ico|svg|mp4)$/i,
      type: 'asset/resource',
    });
    return config;
  }
};

export default nextConfig;

// This file should be deleted to avoid conflicts with next.config.ts
