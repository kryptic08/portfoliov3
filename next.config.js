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
  
  // Webpack configuration for static assets and browser polyfills
  webpack: (config, { webpack, isServer }) => {
    config.module.rules.push({
      test: /\.(png|jpg|jpeg|gif|webp|avif|ico|svg|mp4)$/i,
      type: 'asset/resource',
    });
    
    // Polyfill browser globals for SSG compatibility with three.js and other client libraries
    config.resolve.fallback = {
      ...config.resolve.fallback,
    };
    
    // Add global polyfills for browser-only libraries during build
    // These are needed for SSG but we'll handle Edge Runtime detection differently
    config.plugins.push(
      new webpack.DefinePlugin({
        'typeof window': '"object"',
        'typeof self': '"object"',
        'self': 'globalThis',
      })
    );
    
    return config;
  },
};

module.exports = nextConfig;
