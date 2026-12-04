import { defineConfig } from 'astro/config';
import react from '@astrojs/react';

export default defineConfig({
  site: 'https://website-maker-pro.github.io',
  base: '/prime',
  integrations: [react()],
  output: 'static',
  build: {
    format: 'directory',
  },
  server: {
    allowedHosts: ['.manus.computer'],
  },
});
