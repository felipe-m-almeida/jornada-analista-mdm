import { defineConfig } from 'vite';

// base relativa: o mesmo build funciona em /jornada-analista-mdm/ no GitHub Pages e na raiz local
export default defineConfig({
  base: './',
  build: { target: 'es2022', chunkSizeWarningLimit: 2000 },
});
