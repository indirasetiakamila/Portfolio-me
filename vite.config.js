import { cpSync, readdirSync } from 'node:fs';
import { defineConfig } from 'vite';

/** The photo booth's cut-out tool is used as it is, straight from its package. */
const cutoutTool = {
  name: 'cutout-tool',
  apply: 'build',
  writeBundle({ dir }) {
    const from = 'node_modules/@mediapipe/selfie_segmentation/';
    for (const file of readdirSync(from).filter((f) =>
      /^selfie_seg.*\.(js|wasm|data|tflite|binarypb)$/.test(f),
    )) {
      cpSync(from + file, `${dir}/cutout/${file}`);
    }
  },
};

// The browser code in src/client is bundled into dist, which Cloudflare serves.
// The {{...}} marks in index.html are filled in by the server on every visit.
export default defineConfig({
  build: { outDir: 'dist', target: 'es2022', chunkSizeWarningLimit: 900 },
  plugins: [cutoutTool],
});
