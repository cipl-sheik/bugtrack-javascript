import cloudflare from '@astrojs/cloudflare';
import bugtrack from '@bugtrack/astro/integration';
// @ts-check
import { defineConfig } from 'astro/config';

// https://astro.build/config
export default defineConfig({
  integrations: [
    bugtrack({
      debug: true,
      sourcemaps: {
        disable: true,
      },
    }),
  ],
  output: 'server',
  adapter: cloudflare(),
});
