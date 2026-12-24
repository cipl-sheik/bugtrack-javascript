import { cloudflare } from '@cloudflare/vite-plugin';
import { bugtrackCloudflareVitePlugin } from '@bugtrack/cloudflare/vite';
import agents from 'agents/vite';
import { defineConfig } from 'vite';

// `agents()` supplies the TC39 decorator transform that `@callable()` needs.
// Auto-instrumentation is the plugin behavior under test: it rewrites
// `src/index.ts` at build time so the entry itself contains no BugTrack calls.
export default defineConfig({
  plugins: [agents(), cloudflare(), bugtrackCloudflareVitePlugin()],
});
