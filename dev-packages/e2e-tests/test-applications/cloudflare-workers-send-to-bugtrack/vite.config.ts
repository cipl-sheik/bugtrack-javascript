import { cloudflare } from '@cloudflare/vite-plugin';
import { bugtrackCloudflareVitePlugin } from '@bugtrack/cloudflare/vite';
import { defineConfig } from 'vite';

// The BugTrack plugin wraps the default export of `src/index.ts` with `withBugTrack` at build time and
// takes the options from `src/instrument.server.ts`, so the entry itself stays uninstrumented.
export default defineConfig({
  plugins: [cloudflare(), bugtrackCloudflareVitePlugin()],
});
