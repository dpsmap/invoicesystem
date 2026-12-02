import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    // 1. SET THE BASE PATH
    // Use '/' if hosting at the root domain (e.g., https://myapp.com)
    // Use './' if hosting on an unknown relative path, or a subfolder like GitHub Pages
    base: '/invoicesystem/', 

    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    
    // 2. EXPLICIT BUILD CONFIG (Optional but recommended)
    build: {
      outDir: 'dist',          // Where the production files will go
      assetsDir: 'assets',     // Where JS/CSS will be nested inside dist
      sourcemap: false,        // Keeps production builds lean
    },

    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
        allowedHosts: [
      "myanmar.ca"
    ]
      
    },
  };
});