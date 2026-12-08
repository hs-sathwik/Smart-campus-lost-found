import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const api = `http://127.0.0.1:${env.PORT || 4000}`;

  return {
    plugins: [react()],
    server: {
      port: 5173,
      open: false,
      proxy: { '/api': api, '/uploads': api },
    },
    build: {
      outDir: 'dist',
      sourcemap: false,
    },
  };
});
