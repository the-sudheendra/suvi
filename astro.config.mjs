import { defineConfig } from 'astro/config';

// Set SITE_URL (e.g. https://sudheendra-weds-vidhatri.pages.dev) when building for
// production so WhatsApp/Facebook link previews get an absolute og:image URL.
export default defineConfig({
  site: process.env.SITE_URL || undefined,
  compressHTML: true,
  build: { inlineStylesheets: 'always' },
  devToolbar: { enabled: false },
});
