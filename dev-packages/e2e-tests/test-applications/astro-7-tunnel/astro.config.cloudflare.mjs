import cloudflare from '@astrojs/cloudflare';
import bugtrack from '@bugtrack/astro/integration';
import { bugtrackCloudflareVitePlugin } from '@bugtrack/cloudflare/vite';
import { defineConfig } from 'astro/config';

// Pages needs `@astrojs/cloudflare` 12, which has no `@cloudflare/vite-plugin` for the BugTrack plugin to wrap.
const pages = !!process.env.E2E_TEST_CF_PAGES;

export default defineConfig({
  ...(!pages && { base: '/docs', trailingSlash: 'always' }),
  integrations: [bugtrack({ sourcemaps: { disable: true } })],
  output: 'server',
  adapter: cloudflare(),
  vite: { plugins: pages ? [] : [bugtrackCloudflareVitePlugin()] },
});
