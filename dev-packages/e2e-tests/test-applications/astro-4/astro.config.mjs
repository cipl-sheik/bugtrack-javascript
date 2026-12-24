import node from '@astrojs/node';
import bugtrack from '@bugtrack/astro/integration';
import { defineConfig } from 'astro/config';

import spotlightjs from '@spotlightjs/astro';

// https://astro.build/config
export default defineConfig({
  output: 'hybrid',
  integrations: [
    bugtrack({
      debug: true,
      sourcemaps: {
        disable: true,
      },
    }),
    spotlightjs(),
  ],
  adapter: node({
    mode: 'standalone',
  }),
  vite: {
    build: {
      rollupOptions: {
        external: ['https'],
      },
    },
  },
});
