import { bugtrackCloudflareVitePlugin } from '@bugtrack/cloudflare/vite';
import { defineConfig } from 'vite';
import { voidPlugin } from 'void';

// The app has no wrangler config and no BugTrack calls. Void generates the Worker entry (`.void/entry.ts`),
// and the BugTrack plugin wraps it at build time.
// Void does not install `wrangler`. It is a dev dependency because `@bugtrack/cloudflare/vite` imports it.
export default defineConfig({
  plugins: [voidPlugin(), bugtrackCloudflareVitePlugin()],
});
