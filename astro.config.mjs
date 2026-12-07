import { defineConfig } from 'astro/config';

// SITE_URL and BASE_PATH let the same build deploy to a root domain or a sub-path
// (for example GitHub Pages project sites). See README.md.
export default defineConfig({
  // Production home: its own subdomain (DECISIONS.md O-01). Override with SITE_URL.
  site: process.env.SITE_URL || 'https://learn.thespottedape.com',
  base: process.env.BASE_PATH || '/',
  trailingSlash: 'always',
});
