import { defineConfig } from 'astro/config';

// SITE_URL and BASE_PATH let the same build deploy to a root domain or a sub-path
// Production is GitHub Pages at the root of marcelmareweb.github.io (docs/DEPLOY.md).
export default defineConfig({
  // Change this (and add public/CNAME) if the course moves to a custom domain.
  site: process.env.SITE_URL || 'https://marcelmareweb.github.io',
  base: process.env.BASE_PATH || '/',
  trailingSlash: 'always',
});
