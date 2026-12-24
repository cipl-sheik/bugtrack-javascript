import { cloudflare } from '@cloudflare/vite-plugin';
import { bugtrackCloudflareVitePlugin } from '@bugtrack/cloudflare/vite';
import { defineConfig } from 'vite';

export default defineConfig({
  // The BugTrack plugin runs first so its build-time transform skips the manually
  // wrapped `Counter` Durable Object and auto-wraps the `MyWorkflow` Workflow
  // before the Cloudflare plugin bundles it.
  plugins: [cloudflare(), bugtrackCloudflareVitePlugin()],
});
