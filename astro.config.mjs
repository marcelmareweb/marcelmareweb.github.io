import { defineConfig } from 'astro/config';

// SITE_URL and BASE_PATH let the same build deploy to a root domain or a sub-path
// Production is Cloudflare Pages at the root of learn.thespottedape.com (docs/DEPLOY.md).
export default defineConfig({
  // Production home: its own subdomain (DECISIONS.md O-01). Override with SITE_URL.
  site: process.env.SITE_URL || 'https://learn.thespottedape.com',
  base: process.env.BASE_PATH || '/',
  trailingSlash: 'always',
});
