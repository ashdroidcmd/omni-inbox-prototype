import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
  // No VITE_ prefix: API_URL is only used by the dev proxy, never exposed to browser code.
  const env = loadEnv(mode, fileURLToPath(new URL('.', import.meta.url)), '');
  return {
    plugins: [react(), tailwindcss()],
    resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
    server: {
      port: 9010,
      // Same origin as the API, so the session cookie works without CORS.
      proxy: { '/api': env.API_URL || 'http://localhost:3000' },
    },
  };
});
