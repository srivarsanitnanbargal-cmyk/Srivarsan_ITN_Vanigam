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
    sitemap({
      // /verify renders on demand, so it is not in the prerendered route list
      // the sitemap is built from. It is a landing page in its own right — an
      // HR person may well search for it — so it is added by hand. Result
      // pages are the same URL with a query string and set noindex themselves.
      customPages: ['https://itnanbargal.com/verify'],
    }),
  ],
  build: {
    inlineStylesheets: 'always',
  },
  prefetch: false,
  devToolbar: { enabled: false },
});
