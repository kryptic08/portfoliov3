#!/usr/bin/env node

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🚀 Testing Cloudflare Pages build...');

try {
  // Clean any existing build artifacts
  console.log('🧹 Cleaning build artifacts...');
  const dirsToClean = ['.next', '.vercel', 'functions'];
  dirsToClean.forEach(dir => {
    if (fs.existsSync(dir)) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
  
  // Run the Cloudflare build
  console.log('🔨 Running Cloudflare build...');
  execSync('npx @cloudflare/next-on-pages@1', { stdio: 'inherit' });
  
  console.log('✅ Build completed successfully!');
} catch (error) {
  console.error('❌ Build failed:', error.message);
  process.exit(1);
}
