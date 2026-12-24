import { cloudflare } from '@cloudflare/vite-plugin';
import { reactRouter } from '@react-router/dev/vite';
import { bugtrackCloudflareVitePlugin } from '@bugtrack/cloudflare/vite';
import { bugtrackReactRouter } from '@bugtrack/react-router/vite';
import { defineConfig } from 'vite';

export default defineConfig(async config => ({
  plugins: [
    cloudflare({ viteEnvironment: { name: 'ssr' } }),
    reactRouter(),
    bugtrackCloudflareVitePlugin(),
    ...((await bugtrackReactRouter(
      { release: { name: 'react-router-8-framework-e2e' }, sourcemaps: { disable: true } },
      config,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
    )) as any[]),
  ],
}));
