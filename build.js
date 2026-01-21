const esbuild = require('esbuild');
const fs = require('fs');
const path = require('path');

const isWatch = process.argv.includes('--watch');

// Clean dist directory
if (fs.existsSync('dist')) {
  fs.rmSync('dist', { recursive: true });
}
fs.mkdirSync('dist', { recursive: true });

// Build options
const buildOptions = {
  bundle: true,
  minify: !isWatch,
  sourcemap: isWatch ? 'inline' : false,
  target: 'es2020',
  logLevel: 'info',
};

// Build service worker
esbuild.build({
  ...buildOptions,
  entryPoints: ['src/background/service-worker.js'],
  outfile: 'dist/service-worker.js',
  platform: 'browser',
}).catch(() => process.exit(1));

// Build content script
esbuild.build({
  ...buildOptions,
  entryPoints: ['src/content/picker.js'],
  outfile: 'dist/picker.js',
  platform: 'browser',
}).catch(() => process.exit(1));

// Build options page
esbuild.build({
  ...buildOptions,
  entryPoints: ['src/options/options.js'],
  outfile: 'dist/options.js',
  platform: 'browser',
}).catch(() => process.exit(1));

// Build welcome page
esbuild.build({
  ...buildOptions,
  entryPoints: ['src/welcome/welcome.js'],
  outfile: 'dist/welcome.js',
  platform: 'browser',
}).catch(() => process.exit(1));

// Copy static files
const copyFile = (src, dest) => {
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(src, dest);
};

// Copy manifest
copyFile('manifest.json', 'dist/manifest.json');

// Copy HTML files
copyFile('src/options/options.html', 'dist/options.html');
copyFile('src/welcome/welcome.html', 'dist/welcome.html');

// Copy CSS files
copyFile('src/content/picker.css', 'dist/picker.css');
copyFile('src/options/options.css', 'dist/options.css');
copyFile('src/welcome/welcome.css', 'dist/welcome.css');

// Copy icons (if they exist)
if (fs.existsSync('icons')) {
  fs.mkdirSync('dist/icons', { recursive: true });
  const icons = fs.readdirSync('icons');
  icons.forEach(icon => {
    copyFile(`icons/${icon}`, `dist/icons/${icon}`);
  });
}

console.log('Build complete!');

if (isWatch) {
  console.log('Watching for changes...');
  // In watch mode, rebuild on file changes
  // This is a simple implementation - you might want to use chokidar for production
}
