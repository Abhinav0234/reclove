import { defineConfig } from 'astro/config';

// Static files for GitHub Pages: every page is a folder with an index.html, so links end in a slash.
export default defineConfig({
  site: 'https://cloverobots.com',
  base: process.env.ASTRO_BASE ?? '/',
  trailingSlash: 'always',
  build: { format: 'directory', inlineStylesheets: 'auto' },
  devToolbar: { enabled: false },
  // three.js is one chunk of about 600 kB. Only the stage imports it, and only when a stage nears the screen.
  vite: { build: { chunkSizeWarningLimit: 800 } },
});
