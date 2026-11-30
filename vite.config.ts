import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // VITE_BASE=/depot/ pour GitHub Pages (avec VITE_ROUTER=hash)
  base: process.env.VITE_BASE ?? '/',
  build: {
    // INLINE_ASSETS=1 : polices intégrées au CSS (page autonome, ex. démo publiée)
    assetsInlineLimit: process.env.INLINE_ASSETS ? 100_000_000 : 4096,
  },
});
