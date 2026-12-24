import { cloudflare } from '@cloudflare/vite-plugin';
import { bugtrackCloudflareVitePlugin } from '@bugtrack/cloudflare/vite';
import { defineConfig } from 'vite';

export default defineConfig({
  // The BugTrack plugin runs first so its build-time transform wraps the worker
  // entry, the self-bound `CounterEntrypoint`, and the `Counter` Durable Object
  // before the Cloudflare plugin bundles it.
  plugins: [cloudflare(), bugtrackCloudflareVitePlugin()],
});
