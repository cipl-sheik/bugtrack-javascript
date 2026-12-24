import { cloudflare } from '@cloudflare/vite-plugin';
import { bugtrackCloudflareVitePlugin } from '@bugtrack/cloudflare/vite';
import { defineConfig } from 'vite';

export default defineConfig({
  // The BugTrack plugin runs first so its build-time transform wraps the worker
  // entry and both Durable Object classes before the Cloudflare plugin bundles it.
  plugins: [cloudflare(), bugtrackCloudflareVitePlugin()],
});
