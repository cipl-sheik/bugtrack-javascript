import { cloudflare } from '@cloudflare/vite-plugin';
import { bugtrackCloudflareVitePlugin } from '@bugtrack/cloudflare/vite';
import { defineConfig } from 'vite';

// Only the Cloudflare variant builds with Vite.
export default defineConfig({
  build: { outDir: 'dist-cloudflare' },
  plugins: [cloudflare(), bugtrackCloudflareVitePlugin()],
});
