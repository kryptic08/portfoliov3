/** @type {import('next').NextConfig} */
const nextConfig = {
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
  // Only use static export for production builds, not development
  ...(process.env.NODE_ENV === 'production' && {
    output: 'export',
    trailingSlash: false,
    basePath: '',
    assetPrefix: '',
  }),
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

module.exports = nextConfig;
