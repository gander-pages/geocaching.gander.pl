// @ts-check
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import starlightThemeGalaxy from 'starlight-theme-galaxy';
import { copyFileSync } from 'node:fs';

export default defineConfig({
  site: 'https://geocaching.gander.pl',
  trailingSlash: 'never',
  integrations: [
    starlight({
      title: 'Gander Geocaching',
      plugins: [starlightThemeGalaxy()],
      defaultLocale: 'root',
      locales: {
        root: { label: 'English', lang: 'en' },
        pl: { label: 'Polski', lang: 'pl' },
      },
    }),
    // Cloudflare serves the nearest 404.html, so the Polish page needs that file name under /pl/.
    {
      name: 'polish-404',
      hooks: {
        'astro:build:done': ({ dir }) =>
          copyFileSync(new URL('pl/404/index.html', dir), new URL('pl/404.html', dir)),
      },
    },
  ],
});
