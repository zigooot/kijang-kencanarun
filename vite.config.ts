import { defineConfig } from 'vitest/config';
import { resolve } from 'node:path';

export default defineConfig({
  base: './',
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 1500,
    rollupOptions: { input: { main: resolve(__dirname, 'index.html'), gallery: resolve(__dirname, 'ui-gallery.html'), facelab: resolve(__dirname, 'face-lab.html') } },
  },
  test: { environment: 'node' },
});
