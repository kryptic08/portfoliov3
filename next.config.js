/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  images: {
    domains: ['cloudflare-pages.com'],
    formats: ['image/avif', 'image/webp'],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    minimumCacheTTL: 60,
    unoptimized: true, // Required for Cloudflare Pages
  },
  webpack(config) {
    // Add support for video files
    config.module.rules.push({
      test: /\.(mp4|webm)$/,
      use: {
        loader: 'file-loader',
        options: {
          publicPath: '/_next/static/videos/',
          outputPath: 'static/videos/',
          name: '[name].[hash].[ext]',
        },
      },
    });
    // Add support for glb and gltf files
    config.module.rules.push({
      test: /\.(glb|gltf)$/,
      type: 'asset/resource',
      generator: {
        filename: 'static/chunks/[path][name][ext]'
      }
    });
    return config;
  },
  // Enable static file serving through /public directory
  assetPrefix: '',
  // Allow importing .glb files
  pageExtensions: ['tsx', 'ts', 'jsx', 'js', 'glb'],
  experimental: {
    // Enable optimizations for faster loading
    optimizeCss: true,
    scrollRestoration: true,
    optimizePackageImports: ['framer-motion', '@react-three/drei'],
    serverComponentsExternalPackages: ['@google/generative-ai'],
    serverActions: true,
    // Add Cloudflare-specific optimizations
    isrMemoryCacheSize: 0, // Disable ISR cache for Cloudflare compatibility
  },
  eslint: {
    ignoreDuringBuilds: true, // Prevent ESLint errors from failing the build
  },
  typescript: {
    ignoreBuildErrors: true, // Prevent TypeScript errors from failing the build during deployment
  },
  // Output standalone build for better Cloudflare compatibility
  output: 'standalone',
}

module.exports = nextConfig
