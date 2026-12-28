import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  define: { __BUILT__: JSON.stringify(new Date().toISOString()) },   // stamped into Dad's page, so it's easy to tell which copy is running          // relative links, so the built page works from any folder or web address
  server: { port: 5199, strictPort: true },
});
