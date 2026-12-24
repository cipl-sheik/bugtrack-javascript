import { cloudflare } from '@cloudflare/vite-plugin';
import { bugtrackCloudflareVitePlugin } from '@bugtrack/cloudflare/vite';
import { defineConfig } from 'vite';

export default defineConfig({
  // The BugTrack transform wraps the entry before the Cloudflare plugin bundles it.
  plugins: [cloudflare(), bugtrackCloudflareVitePlugin()],
});
