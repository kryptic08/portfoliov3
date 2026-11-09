/** @type {import('next').NextConfig} */

const nextConfig = {
  distDir: process.env.NEXT_DIST_DIR || '.next',
  reactStrictMode: true,
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    domains: ['cloudflare-pages.com'],
    formats: ['image/avif', 'image/webp'],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    minimumCacheTTL: 60,
    unoptimized: true, // Required for Cloudflare Pages
  },
  poweredByHeader: false,
  
  // Enable static file serving through /public directory
  assetPrefix: '',
  // Allow importing .glb files
  pageExtensions: ['tsx', 'ts', 'jsx', 'js', 'glb'],
  // Move skipTrailingSlashRedirect to root level (out of experimental)
  skipTrailingSlashRedirect: true,
  
  async redirects() {
    return [
      {
        source: '/certificate',
        destination: '/certificates',
        permanent: true,
      },
    ];
  },
  
  experimental: {
    // Enable optimizations for faster loading
    optimizeCss: true,
    scrollRestoration: true,
    optimizePackageImports: ['framer-motion', '@react-three/drei', 'react-icons', 'lucide-react', 'gsap'],
    serverComponentsExternalPackages: ['@google/generative-ai'],
  },
  
  webpack(config, { isServer }) {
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
    
    // Add support for other static assets
    config.module.rules.push({
      test: /\.(png|jpg|jpeg|gif|webp|avif|ico|svg)$/i,
      type: 'asset/resource',
    });
    
    // Prevent UAParser from being bundled in edge runtime builds
    config.externals = config.externals || [];
    if (Array.isArray(config.externals)) {
      config.externals.push({
        'ua-parser-js': 'commonjs ua-parser-js'
      });
    }
    
    // Prevent DotLottieReact from being bundled on server side
    if (isServer) {
      config.externals = config.externals || [];
      if (Array.isArray(config.externals)) {
        config.externals.push({
          '@lottiefiles/dotlottie-react': 'commonjs @lottiefiles/dotlottie-react',
          '@lottiefiles/dotlottie-web': 'commonjs @lottiefiles/dotlottie-web'
        });
      }
    }
    
    return config;
  },
};

module.exports = nextConfig;
