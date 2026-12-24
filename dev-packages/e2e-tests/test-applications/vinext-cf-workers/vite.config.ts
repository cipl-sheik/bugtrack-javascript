import { cloudflare } from '@cloudflare/vite-plugin';
import { bugtrackCloudflareVitePlugin } from '@bugtrack/cloudflare/vite';
import { workersCacheCdnAdapter } from '@vinext/cloudflare/cache/workers-cache-cdn-adapter';
import vinext from 'vinext';
import { defineConfig } from 'vite';

// `worker/index.ts` contains no BugTrack calls: in a vinext build the plugin wraps it with `withBugTrack` from
// `@bugtrack/nextjs/cloudflare`.
export default defineConfig({
  plugins: [
    // The `vinext-cf-workers (workers cache)` variant renders cacheable pages in the `VinextCachedResponse`
    // entrypoint, which the default export calls through `ctx.exports`.
    vinext(process.env.E2E_VINEXT_WORKERS_CACHE ? { cache: { cdn: workersCacheCdnAdapter() } } : {}),
    cloudflare({ viteEnvironment: { name: 'rsc', childEnvironments: ['ssr'] } }),
    bugtrackCloudflareVitePlugin(),
  ],
});
