import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'path';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '');
  return {
    plugins: [react(), tailwindcss()],
    define: {
      'process.env.GROQ_API_KEY': JSON.stringify(env.GROQ_API_KEY),
    },
    resolve: {
      alias: { '@': path.resolve(__dirname, './src') },
    },
    // 👇 AGREGA ESTE BLOQUE COMPLETO PARA DIVIDIR EL CÓDIGO Y REDUCIR EL PESO 👇
    build: {
      chunkSizeWarningLimit: 1000,
      rollupOptions: {
        output: {
          manualChunks: {
            'react-vendor': ['react', 'react-dom', 'react-router-dom'],
            'ui-vendor': ['lucide-react', 'framer-motion', 'clsx', 'tailwind-merge'],
            'pdf-vendor': ['jspdf', 'jspdf-autotable', 'html2canvas'],
            'utils-vendor': ['date-fns', 'zod', 'qrcode'],
          },
        },
      },
    },
    // 👆 FIN DEL BLOQUE AGREGADO 👆
  };
});