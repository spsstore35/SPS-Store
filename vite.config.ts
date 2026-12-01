import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// Served under https://sps-warehouse.vercel.app/website (rewrite in the warehouse repo
// proxies /website/* to this project), and directly at https://sps-store.vercel.app/website.
export default defineConfig({
  base: '/website/',
  plugins: [react(), tailwindcss()],
});
