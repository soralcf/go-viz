import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => ({
  plugins: [react()],
  // GitHub Pages serves under /go-viz/ in production; root / in local dev
  base: mode === 'production' ? '/go-viz/' : '/',
  build: {
    outDir: 'dist',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/react') || id.includes('node_modules/scheduler')) {
            return 'vendor-react';
          }
          if (id.includes('node_modules/lucide-react')) {
            return 'vendor-icons';
          }
          if (id.includes('/src/modules/m1')) return 'ch1-basics';
          if (id.includes('/src/modules/m2')) return 'ch2-interface';
          if (id.includes('/src/modules/m3')) return 'ch3-concurrency';
          if (id.includes('/src/modules/m4')) return 'ch4-runtime';
          if (id.includes('/src/modules/m5') || id.includes('/src/modules/m6')) {
            return 'ch56-engineering';
          }
        },
      },
    },
  },
}));
