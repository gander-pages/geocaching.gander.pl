import { cloudflare } from "@cloudflare/vite-plugin";
import { defineConfig } from "vite";

// Only the Worker is built here, after `astro build` (Astro does not read this file):
// the finished site in dist/ is copied through as the static assets.
export default defineConfig({
  publicDir: "dist",
  plugins: [cloudflare()],
});
