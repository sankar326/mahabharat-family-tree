import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Relative base './' guarantees assets resolve cleanly on GitHub Pages subpaths
// (e.g. https://<user>.github.io/<repo>/) as well as custom domains and local preview.
export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    target: 'es2022',
    sourcemap: false,
  },
});
