import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // VITE_BASE=./ permet de servir le build depuis un sous-dossier (avec VITE_ROUTER=hash)
  base: process.env.VITE_BASE ?? '/',
});
