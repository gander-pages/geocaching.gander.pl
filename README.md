# geocaching.gander.pl

My geocaching site, built with [Astro Starlight](https://starlight.astro.build/) and
[starlight-theme-galaxy](https://frostybee.github.io/starlight-theme-galaxy/), served as static assets
by Cloudflare Workers. English at `/`, Polish at `/pl`.

## Run and build

Needs Node 26 (see `.nvmrc`).

```sh
npm ci
npm run dev        # development server
npm test           # data conversion tests
npm run check      # type check (TypeScript 6: astro check does not support 7 yet)
npm run build      # static site in dist/
npx cf-wrangler build && npx cf-wrangler dev   # serve the build the way Cloudflare does
```

## Refresh data

1. On geocaching.com open Pocket Queries, queue **My Finds** and download the zip (Premium only).
2. Unzip it into `data/raw/` (ignored by git).
3. Run `npm run data:finds -- data/raw/<file>.gpx`.
4. Commit `src/data/finds.json`.

**This repository is public.** Never commit the export: it holds your e-mail address, log texts, hints and
coordinates. The script keeps only counts and dates.

## Deploy

Cloudflare Workers Builds is connected to this repository:

| Setting | Value |
|---|---|
| Build command | `npm run build` |
| Deploy command (`main`) | `npx cf-wrangler build && npx cf deploy --prebuilt` |
| Preview command (other branches) | `npm run deploy:preview` |

A push to `main` deploys to <https://geocaching.gander.pl>; other branches get a Preview.
`npm run deploy` deploys by hand.

### Alias domain

`gc.gander.pl` redirects to the canonical domain with a Cloudflare Redirect Rule in the `gander.pl` zone:

- DNS record: `AAAA gc 100::`, proxied
- Filter: `(http.host eq "gc.gander.pl")`
- Type: Dynamic, `concat("https://geocaching.gander.pl", http.request.uri.path)`
- Status: 302 (temporary, for now), preserve query string

## Analytics

[Medama](https://oss.medama.io/), self-hosted at `medama.gander.tools`.

- `MEDAMA_SRC` (`env` in `cloudflare.config.ts`) is the tracker script URL. It is a runtime variable: the build does
  not see it. Without it no tracker is added.
- A deploy deletes plain-text dashboard variables (there is no `keep_vars`). Keep a value that is not in
  `cloudflare.config.ts` as a secret.
- The Worker (`worker/index.js`) adds the script on `geocaching.gander.pl` only, never on Previews or locally.
- Tracked: page views with `section` and `lang`; clicks on links and buttons, opening and closing of groups,
  theme and language switches, social links (`src/components/Footer.astro`). Query strings, search terms and
  form values are not sent with click events.
- The session recorder (`https://mws03-53341.wykr.es/recorder.js`, `RECORDER_TAG` in `worker/index.js`) is added the same way, on the production hostname only. It needs no variable.
- Every page shows a privacy notice bar (texts in `src/content/i18n/`). Update it if tracking changes.
- Enable **Click Events** and **Page View Events** in the tracker settings of the Medama dashboard.

## Data source

Statistics are calculated from my own "My Finds" export from
[Geocaching.com](https://www.geocaching.com/), whose
[terms of use](https://www.geocaching.com/account/documents/termsofuse) limit exports to personal use. Only
aggregated numbers are published here.
