import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // Old Android WebViews: keep the output to widely supported syntax
  build: { target: ['chrome87', 'safari14'] },
  server: {
    // The laptop service's plain loopback port; a development copy sets CODEDECK_ADB_PORT
    proxy: { '/ws': { target: `ws://127.0.0.1:${process.env.CODEDECK_ADB_PORT || 7483}`, ws: true } },
  },
});
