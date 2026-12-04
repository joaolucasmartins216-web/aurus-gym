import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, '.')
    }
  },
  build: {
    // O APK carrega os arquivos localmente; um aviso acima de 1,5 MB indica regressão de tamanho.
    chunkSizeWarningLimit: 1500
  }
});
