import { cloudflare } from '@cloudflare/vite-plugin';
import { bugtrackCloudflareVitePlugin } from '@bugtrack/cloudflare/vite';
import { defineConfig } from 'vite';

export default defineConfig({
  // The BugTrack plugin runs first so its build-time transform runs over the
  // worker entry — it must skip the imported/re-exported `Counter` (wrapped in
  // `./counter`) and only wrap the plain default export.
  plugins: [cloudflare(), bugtrackCloudflareVitePlugin()],
});
