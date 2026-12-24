import { cloudflare } from '@cloudflare/vite-plugin';
import { bugtrackCloudflareVitePlugin } from '@bugtrack/cloudflare/vite';
import { defineConfig } from 'vite';

export default defineConfig({
  // The BugTrack plugin runs first so its build-time transform skips the manually
  // wrapped `Manual` DO and auto-wraps `Auto` before the Cloudflare plugin bundles it.
  plugins: [cloudflare(), bugtrackCloudflareVitePlugin()],
});
