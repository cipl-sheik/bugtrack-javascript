import node from '@astrojs/node';
import bugtrack from '@bugtrack/astro/integration';
import { defineConfig } from 'astro/config';

export default defineConfig({
  base: '/docs',
  trailingSlash: 'always',
  integrations: [bugtrack({ sourcemaps: { disable: true } })],
  output: 'server',
  adapter: node({ mode: 'standalone' }),
});
