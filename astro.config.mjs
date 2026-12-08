import { defineConfig } from 'astro/config';

// SITE_URL  — public origin, e.g. https://the-sudheendra.github.io (link previews use SHARE_URL in invitation.ts)
// BASE_PATH — sub-path the site is served from, e.g. /suvi/ on GitHub Pages (defaults to /)
export default defineConfig({
  site: process.env.SITE_URL || undefined,
  base: process.env.BASE_PATH || '/',
  compressHTML: true,
  build: { inlineStylesheets: 'always' },
  devToolbar: { enabled: false },
  // inline the small intro script (~5 KB) instead of a separate request
  vite: { build: { assetsInlineLimit: 8192 } },
});
