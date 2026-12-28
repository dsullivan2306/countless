import { defineConfig } from 'vite';

export default defineConfig({
  base: './',          // relative links, so the built page works from any folder or web address
  server: { port: 5199, strictPort: true },
});
