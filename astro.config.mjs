import { defineConfig } from 'astro/config';

// SITE_URL and BASE_PATH let the same build deploy to a root domain or a sub-path
// (for example GitHub Pages project sites). See README.md.
export default defineConfig({
  site: process.env.SITE_URL || 'http://localhost:4321',
  base: process.env.BASE_PATH || '/',
  trailingSlash: 'always',
});
