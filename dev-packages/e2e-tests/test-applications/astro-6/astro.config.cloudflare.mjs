import bugtrack from '@bugtrack/astro/integration';
// @ts-check
import { defineConfig } from 'astro/config';
import cloudflare from '@astrojs/cloudflare';
import { bugtrackCloudflareVitePlugin } from '@bugtrack/cloudflare/vite';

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
  security: {
    allowedDomains: [{ hostname: 'localhost' }],
  },
  adapter: cloudflare(),
  vite: {
    plugins: [bugtrackCloudflareVitePlugin()],
  },
});
