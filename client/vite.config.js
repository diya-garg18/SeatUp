import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    // requests to /api go to the Express server, so the browser needs no CORS setup
    proxy: { '/api': process.env.API_URL ?? 'http://localhost:5000' },
  },
});
