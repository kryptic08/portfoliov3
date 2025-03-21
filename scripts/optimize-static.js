const fs = require('fs');
const path = require('path');

// Define directories
const outDir = path.join(process.cwd(), 'out');
const publicDir = path.join(process.cwd(), 'public');

// Function to copy files recursively
function copyDirSync(srcDir, destDir) {
  if (!fs.existsSync(destDir)) {
    fs.mkdirSync(destDir, { recursive: true });
  }

  const entries = fs.readdirSync(srcDir, { withFileTypes: true });

  for (const entry of entries) {
    const srcPath = path.join(srcDir, entry.name);
    const destPath = path.join(destDir, entry.name);

    if (entry.isDirectory()) {
      copyDirSync(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

// Make sure public directory is copied to 'out'
if (fs.existsSync(outDir) && fs.existsSync(publicDir)) {
  console.log('Ensuring all public assets are copied to output directory...');
  copyDirSync(publicDir, outDir);
  console.log('Done optimizing static export.');
} else {
  console.error('Error: Make sure to run "next build" first.');
}
