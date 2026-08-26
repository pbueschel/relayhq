import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath, URL } from 'node:url';

// GitHub Pages serves this project from /relayhq/. `base` must match or every
// asset 404s. Override with BASE=/ for local preview of the production build.
//
// v2 ships alongside v1 rather than replacing it: BASE=/relayhq/v2/ builds into
// dist/ and the workflow publishes it under the v2 path, so the original demo
// URL keeps working while the new one is shown. Hash routing means deep links
// survive either way.
const base = process.env.BASE ?? '/relayhq/';

export default defineConfig({
  base,
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  build: {
    outDir: 'dist',
    // The prototype is one app; a single chunk keeps Pages simple and fast.
    chunkSizeWarningLimit: 1600,
  },
});
