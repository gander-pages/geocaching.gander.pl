// @ts-check
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import starlightThemeGalaxy from 'starlight-theme-galaxy';
import { copyFileSync } from 'node:fs';
import { externalInlineScripts } from './src/integrations/external-inline-scripts.mjs';

export default defineConfig({
  site: 'https://geocaching.gander.pl',
  trailingSlash: 'never',
  // The statistics page was folded into the home page.
  redirects: { '/stats': '/', '/pl/stats': '/pl' },
  vite: {
    // Never inline small hoisted scripts into the HTML; they become /_astro/*.js files instead.
    build: { assetsInlineLimit: 0 },
  },
  integrations: [
    starlight({
      title: 'Geocaching',
      description: 'Geocaching statistics and adventures of gander.pl.',
      logo: { src: './src/assets/gander-duck.png', alt: 'Gander duck' },
      favicon: '/favicon.ico',
      social: [{ icon: 'github', label: 'GitHub', href: 'https://github.com/gander' }],
      sidebar: [
        { label: 'My Geocaching', translations: { pl: 'Mój geocaching' }, link: '/' },
        { label: 'My first log', translations: { pl: 'Mój pierwszy wpis' }, link: '/first-log' },
        { label: 'My caches', translations: { pl: 'Moje skrytki' }, link: '/caches' },
        // A plain link styled as a child of "My caches", which stays a page rather than a group.
        { label: 'Troll', link: '/caches/troll', attrs: { class: 'sidebar-child' } },
        { label: 'Leśny Dworek', link: '/caches/lesny-dworek', attrs: { class: 'sidebar-child' } },
        { label: 'Różan', link: '/caches/rozan', attrs: { class: 'sidebar-child' } },
        { label: 'Rules', translations: { pl: 'Zasady' }, link: '/thoughts' },
        { label: 'Attributes', translations: { pl: 'Atrybuty' }, link: '/attributes' },
      ],
      tableOfContents: false,
      customCss: ['./src/styles/custom.css'],
      components: {
        Footer: './src/components/Footer.astro',
        LanguageSelect: './src/components/LanguageSelect.astro',
      },
      plugins: [
        starlightThemeGalaxy(),
        // Own theme switch, set after the theme so that it replaces the theme's one without a warning.
        {
          name: 'own-theme-select',
          hooks: {
            'config:setup': ({ config, updateConfig }) =>
              updateConfig({
                components: { ...config.components, ThemeSelect: './src/components/ThemeSelect.astro' },
              }),
          },
        },
      ],
      defaultLocale: 'root',
      locales: {
        root: { label: 'English', lang: 'en' },
        pl: { label: 'Polski', lang: 'pl' },
      },
    }),
    // Moves the remaining inline scripts into files. Before polish-404, so the copy is rewritten too.
    externalInlineScripts(),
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
