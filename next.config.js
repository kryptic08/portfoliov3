/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  webpack: (config) => {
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
  pageExtensions: ['tsx', 'ts', 'jsx', 'js', 'glb']
}

module.exports = nextConfig
