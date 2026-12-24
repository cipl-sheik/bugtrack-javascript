import { cloudflare } from '@cloudflare/vite-plugin';
import { bugtrackCloudflareVitePlugin } from '@bugtrack/cloudflare/vite';
import solid from '@solidjs/vite-plugin';
import { defineConfig } from 'vite';

// On Cloudflare, `bugtrackCloudflareVitePlugin` wraps the Worker entry with `withBugTrack` and reads the options from
// `instrument.server.ts` next to the wrangler config, so `start.serverSetup` is not used.
export default defineConfig({
  plugins: [
    cloudflare({ viteEnvironment: { name: 'ssr' } }),
    solid({
      start: { clientSetup: './src/instrument.client.ts' },
      ssr: true,
      serverFunctions: true,
      observe: process.env.SOLID_OBSERVE === '1',
    }),
    bugtrackCloudflareVitePlugin(),
  ],
  build: {
    target: 'esnext',
  },
  envPrefix: 'PUBLIC_',
});
