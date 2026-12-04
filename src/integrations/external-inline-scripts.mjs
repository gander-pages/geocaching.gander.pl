/**
 * Astro integration that moves every inline `<script>` of the built HTML into its own file.
 *
 * Starlight renders a few small scripts inline on every page (theme provider, theme picker
 * update, search shortcut, sidebar state restore). After the build, this integration writes
 * each distinct script body once to `/_astro/inline/<hash>.js` and replaces the inline script
 * with `<script src="…">`, keeping its other attributes (`type="module"`, `aria-hidden`, …).
 *
 * A classic script with `src` and without `async`/`defer` still runs at the same point of
 * parsing, so the theme script keeps blocking rendering in `<head>` and there is no flash of
 * the wrong theme. The file name is a content hash, so the files can be cached for good.
 *
 * Only the production build is changed; `astro dev` keeps the scripts inline.
 * Hoisted Astro module scripts are kept out of the HTML by `vite.build.assetsInlineLimit: 0`.
 */
import { createHash } from 'node:crypto';
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

// A `<script>` without a `src` attribute, with its attributes and body.
const INLINE_SCRIPT = /<script(?![^>]*\ssrc\s*=)((?:\s[^>]*)?)>([\s\S]*?)<\/script>/gi;
// Script types that are JavaScript; anything else (JSON-LD, import maps, …) stays inline.
const JS_TYPE = /\stype\s*=\s*["']?(?:module|text\/javascript|application\/javascript)["']?/i;
const ANY_TYPE = /\stype\s*=/i;

/** @returns {import('astro').AstroIntegration} */
export function externalInlineScripts() {
	let assetsDir = '_astro';
	let base = '/';

	return {
		name: 'external-inline-scripts',
		hooks: {
			'astro:config:done': ({ config }) => {
				assetsDir = config.build.assets;
				base = config.base.endsWith('/') ? config.base : `${config.base}/`;
			},
			'astro:build:done': ({ dir, logger }) => {
				const distDir = fileURLToPath(dir);
				const outDir = join(distDir, assetsDir, 'inline');
				const written = new Set();
				let replaced = 0;

				const pages = readdirSync(distDir, { recursive: true, encoding: 'utf8' }).filter((file) =>
					file.endsWith('.html'),
				);

				for (const page of pages) {
					const path = join(distDir, page);
					const html = readFileSync(path, 'utf8');
					const updated = html.replace(INLINE_SCRIPT, (tag, attributes, body) => {
						if (!body.trim()) return tag;
						if (ANY_TYPE.test(attributes) && !JS_TYPE.test(attributes)) return tag;

						const name = `${createHash('sha256').update(body).digest('base64url').slice(0, 12)}.js`;
						if (!written.has(name)) {
							mkdirSync(outDir, { recursive: true });
							writeFileSync(join(outDir, name), body);
							written.add(name);
						}
						replaced++;
						return `<script${attributes} src="${base}${assetsDir}/inline/${name}"></script>`;
					});
					if (updated !== html) writeFileSync(path, updated);
				}

				logger.info(`Moved ${replaced} inline scripts from ${pages.length} pages into ${written.size} files.`);
			},
		},
	};
}
