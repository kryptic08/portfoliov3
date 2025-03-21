/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  eslint: {
    // This setting will ignore ESLint errors during build
    ignoreDuringBuilds: true,
  },
  typescript: {
    // This setting will ignore TypeScript errors during build
    ignoreBuildErrors: true,
  },
  images: {
    domains: ['*'],
    formats: ['image/avif', 'image/webp'],
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**',
      },
    ],
    // Don't force unoptimized images unless needed for static export
    unoptimized: process.env.NODE_ENV === 'production',
  },
  // Only use export for production builds
  output: process.env.NODE_ENV === 'production' ? 'export' : undefined,
  // Keep original image quality
  webpack: (config) => {
    config.module.rules.push({
      test: /\.(png|jpg|jpeg|gif|webp|avif|ico|svg)$/i,
      type: 'asset/resource',
    });
    return config;
  }
};

export default nextConfig;
