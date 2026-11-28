import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The 3D walkthrough in story/ is the home page; this profile site is served under /profile/.
export default defineConfig({
  plugins: [react()],
  base: '/profile/',
  build: {
    outDir: 'dist/profile',
    target: 'es2020',
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      output: {
        manualChunks: {
          three: ['three', '@react-three/fiber'],
          motion: ['framer-motion'],
        },
      },
    },
  },
});
