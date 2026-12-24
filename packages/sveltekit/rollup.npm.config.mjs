import { makeBaseNPMConfig, makeNPMConfigVariants } from '@bugtrack-internal/rollup-utils';

export default makeNPMConfigVariants(
  makeBaseNPMConfig({
    entrypoints: [
      'src/index.server.ts',
      'src/index.client.ts',
      'src/index.worker.ts',
      'src/index.workerd.ts',
      'src/client/index.ts',
      // Browser-tracing variants, kept as standalone entrypoints so the `bugtrackSvelteKit()` plugin
      // (or the `exports` fallback) can select one per SvelteKit version.
      'src/client/svelte4BrowserTracing.ts',
      'src/client/svelte5BrowserTracing.ts',
      'src/server/index.ts',
      'src/worker/index.ts',
      'src/vite/index.ts',
      'src/opentelemetryApi.ts',
    ],
    packageSpecificConfig: {
      // Keep the variant subpath external so the transpiled output preserves the import for the
      // consumer to resolve (via `exports` or the `bugtrackSvelteKit()` plugin).
      external: [
        'svelte',
        '$app/state',
        '$app/stores',
        '@bugtrack/sveltekit/browser-tracing-variant',
        'cloudflare:workers',
      ],
      output: {
        dynamicImportInCjs: true,
      },
    },
  }),
);
