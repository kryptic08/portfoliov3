const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('Installing missing critters dependency...');

try {
  // Check if package.json exists
  const packageJsonPath = path.join(__dirname, 'package.json');
  if (!fs.existsSync(packageJsonPath)) {
    console.error('Error: package.json file not found');
    process.exit(1);
  }

  // Run npm install command
  execSync('npm install critters@0.0.20 --save', { stdio: 'inherit' });
  console.log('Successfully installed critters dependency');

} catch (error) {
  console.error('Error installing dependency:', error);
  process.exit(1);
}
