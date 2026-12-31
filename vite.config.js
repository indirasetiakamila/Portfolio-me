import { defineConfig } from 'vite';

// The browser code in src/client is bundled into dist, which Cloudflare serves.
// The {{...}} marks in index.html are filled in by the server on every visit.
export default defineConfig({
  build: { outDir: 'dist', target: 'es2022', chunkSizeWarningLimit: 900 },
});
