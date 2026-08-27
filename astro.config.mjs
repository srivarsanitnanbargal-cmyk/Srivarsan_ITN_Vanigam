// @ts-check
import { defineConfig } from 'astro/config';
import vercel from '@astrojs/vercel';
import sitemap from '@astrojs/sitemap';

// Static is the default in Astro 5+. The adapter is present only so that
// /verify can opt into on-demand rendering via `export const prerender = false`.
// Every other route is prerendered to HTML at build time and served from the CDN.
export default defineConfig({
  site: 'https://itnanbargal.com',
  adapter: vercel(),
  integrations: [
    // /verify is picked up automatically despite rendering on demand, so no
    // customPages entry is needed — adding one listed the same page twice,
    // once with a trailing slash and once without. Result pages are the same
    // URL with a query string and set noindex themselves.
    sitemap(),
  ],
  build: {
    inlineStylesheets: 'always',
  },
  prefetch: false,
  devToolbar: { enabled: false },
});
