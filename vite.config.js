import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// Pustaka fondasi dipisah ke chunk vendor sendiri: tiap chunk < 500 KB, dan cache browser
// tetap terpakai saat kode halaman berubah. vendor-pohon (React Flow + dagre) dipakai halaman 04–06, vendor-grafik (Recharts)
// halaman 07; keduanya hanya diunduh saat halamannya dibuka (lihat src/muatHalaman.js).
const vendor = (nama, paket, priority) => ({
  name: nama,
  test: new RegExp(`[\\\\/]node_modules[\\\\/](${paket.join('|')})[\\\\/]`),
  priority,
});

// Saat dev, semua permintaan /api diteruskan ke Express (:3000).
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    proxy: { '/api': 'http://localhost:3000' },
  },
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            vendor('vendor-react', ['react', 'react-dom', 'scheduler'], 40),
            vendor('vendor-router', ['react-router', 'cookie', 'set-cookie-parser'], 30),
            vendor('vendor-motion', ['motion', 'motion-dom', 'motion-utils', 'framer-motion'], 20),
            vendor('vendor-pohon', ['@xyflow', '@dagrejs', 'd3-zoom', 'd3-selection', 'd3-drag', 'd3-dispatch', 'd3-transition', 'd3-timer', 'd3-interpolate', 'd3-color', 'd3-ease', 'classcat'], 15),
            vendor('vendor-grafik', ['recharts', 'victory-vendor', 'd3-scale', 'd3-shape', 'd3-path', 'd3-array', 'd3-format', 'd3-time', 'd3-time-format', 'internmap', 'es-toolkit', 'decimal.js-light', 'reselect', 'immer', 'react-redux', 'redux', '@reduxjs', 'redux-thunk', 'eventemitter3', 'tiny-invariant', 'use-sync-external-store', 'clsx'], 12),
            vendor('vendor-ui', ['@tanstack', 'zustand', 'sonner', 'lenis', '@radix-ui', 'radix-ui', '@floating-ui', 'react-remove-scroll', 'react-remove-scroll-bar', 'react-style-singleton', 'use-callback-ref', 'use-sidecar', 'aria-hidden', 'tslib', 'get-nonce', 'detect-node-es'], 10),
          ],
        },
      },
    },
  },
});
