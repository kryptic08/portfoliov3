// Import polyfill FIRST before any other code
require('./polyfill-first.js');

/** @type {import('next').NextConfig} */

// Load polyfill before anything else
require('./polyfill.js');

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
  // Disable static export for Cloudflare Pages compatibility
  // Static export disabled because it causes "self is not defined" errors during SSG
  // Cloudflare Pages can work with standard Next.js builds
  ...(process.env.ENABLE_STATIC_EXPORT === 'true' && {
    output: 'export',
    trailingSlash: false,
    basePath: '',
    assetPrefix: '',
  }),
  poweredByHeader: false,
  
  // Disable prerendering for problematic routes
  experimental: {
    skipTrailingSlashRedirect: true,
  },
  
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
    
    // Add global polyfills for SSG builds - this fixes the "self is not defined" error
    // Temporarily disabled to fix window.location issues
    // const definePluginConfig = {
    //   'typeof window': JSON.stringify('object'),
    //   'typeof self': JSON.stringify('object'),
    //   'typeof global': JSON.stringify('object'),
    // };

    // if (isServer) {
    //   // For server-side builds, provide mock objects
    //   definePluginConfig['self'] = 'globalThis';
    //   definePluginConfig['window'] = JSON.stringify({
    //     location: {
    //       protocol: 'http:',
    //       hostname: 'localhost',
    //       port: '3000',
    //       origin: 'http://localhost:3000',
    //       pathname: '/',
    //       search: '',
    //       hash: '',
    //       href: 'http://localhost:3000/'
    //     }
    //   });
    //   definePluginConfig['global'] = 'globalThis';
    // }

    // config.plugins.push(
    //   new webpack.DefinePlugin(definePluginConfig)
    // );
    
    return config;
  },
};

module.exports = nextConfig;
