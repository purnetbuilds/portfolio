import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

const SITE = 'https://purnet-ux.vercel.app';

export default defineConfig({
  site: SITE,
  integrations: [
    sitemap({
      filter: (page) => !/\/404\/?$/.test(new URL(page).pathname),
      // No trailing slash (except the root), matching Base.astro's canonicals and vercel.json cleanUrls.
      serialize: (item) => ({ ...item, url: item.url === `${SITE}/` ? item.url : item.url.replace(/\/+$/, '') }),
    }),
  ],
});
