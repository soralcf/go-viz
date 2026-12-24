import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => ({
  plugins: [react()],
  // GitHub Pages serves under /go-viz/ in production; root / in local dev
  base: mode === 'production' ? '/go-viz/' : '/',
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
}));
