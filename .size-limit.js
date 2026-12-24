const builtinModules = require('module').builtinModules;
const nodePrefixedBuiltinModules = builtinModules.map(m => `node:${m}`);

module.exports = [
  // Browser SDK (ESM)
  {
    name: '@bugtrack/browser',
    path: 'packages/browser/build/npm/esm/prod/index.js',
    import: createImport('init'),
    gzip: true,
  },
  {
    name: '@bugtrack/browser - with treeshaking flags',
    path: 'packages/browser/build/npm/esm/prod/index.js',
    import: createImport('init'),
    gzip: true,
    define: {
      __BUGTRACK_DEBUG__: false,
      __RRWEB_EXCLUDE_SHADOW_DOM__: true,
      __RRWEB_EXCLUDE_IFRAME__: true,
      __BUGTRACK_EXCLUDE_REPLAY_WORKER__: true,
    },
  },
  {
    name: '@bugtrack/browser - with treeshaking flags tracing without tracing',
    path: 'packages/browser/build/npm/esm/prod/index.js',
    import: createImport('init'),
    gzip: true,
    define: {
      __BUGTRACK_DEBUG__: false,
      __RRWEB_EXCLUDE_SHADOW_DOM__: true,
      __RRWEB_EXCLUDE_IFRAME__: true,
      __BUGTRACK_EXCLUDE_REPLAY_WORKER__: true,
      __BUGTRACK_TRACING__: false,
    },
  },
  {
    name: '@bugtrack/browser (incl. Tracing)',
    path: 'packages/browser/build/npm/esm/prod/index.js',
    import: createImport('init', 'browserTracingIntegration'),
    gzip: true,
  },
  {
    name: '@bugtrack/browser (incl. Tracing Core)',
    path: 'packages/browser/build/npm/esm/prod/index.js',
    import: createImport('init', 'browserTracingCoreIntegration'),
    gzip: true,
  },
  {
    name: '@bugtrack/browser (incl. Tracing + Span Streaming)',
    path: 'packages/browser/build/npm/esm/prod/index.js',
    import: createImport('init', 'browserTracingIntegration', 'spanStreamingIntegration'),
    gzip: true,
  },
  {
    name: '@bugtrack/browser (incl. Tracing, Profiling)',
    path: 'packages/browser/build/npm/esm/prod/index.js',
    import: createImport('init', 'browserTracingIntegration', 'browserProfilingIntegration'),
    gzip: true,
  },
  {
    name: '@bugtrack/browser (incl. Tracing, Replay)',
    path: 'packages/browser/build/npm/esm/prod/index.js',
    import: createImport('init', 'browserTracingIntegration', 'replayIntegration'),
    gzip: true,
  },
  {
    name: '@bugtrack/browser (incl. Tracing, Replay) - with treeshaking flags',
    path: 'packages/browser/build/npm/esm/prod/index.js',
    import: createImport('init', 'browserTracingIntegration', 'replayIntegration'),
    gzip: true,
    define: {
      __BUGTRACK_DEBUG__: false,
      __RRWEB_EXCLUDE_SHADOW_DOM__: true,
      __RRWEB_EXCLUDE_IFRAME__: true,
      __BUGTRACK_EXCLUDE_REPLAY_WORKER__: true,
    },
  },
  {
    name: '@bugtrack/browser (incl. Tracing, Replay with Canvas)',
    path: 'packages/browser/build/npm/esm/prod/index.js',
    import: createImport('init', 'browserTracingIntegration', 'replayIntegration', 'replayCanvasIntegration'),
    gzip: true,
  },
  {
    name: '@bugtrack/browser (incl. Tracing, Replay, Feedback)',
    path: 'packages/browser/build/npm/esm/prod/index.js',
    import: createImport('init', 'browserTracingIntegration', 'replayIntegration', 'feedbackIntegration'),
    gzip: true,
  },
  {
    name: '@bugtrack/browser (incl. Feedback)',
    path: 'packages/browser/build/npm/esm/prod/index.js',
    import: createImport('init', 'feedbackIntegration'),
    gzip: true,
  },
  {
    name: '@bugtrack/browser (incl. sendFeedback)',
    path: 'packages/browser/build/npm/esm/prod/index.js',
    import: createImport('init', 'sendFeedback'),
    gzip: true,
  },
  {
    name: '@bugtrack/browser (incl. FeedbackAsync)',
    path: 'packages/browser/build/npm/esm/prod/index.js',
    import: createImport('init', 'feedbackAsyncIntegration'),
    gzip: true,
  },
  {
    name: '@bugtrack/browser (incl. Metrics)',
    path: 'packages/browser/build/npm/esm/prod/index.js',
    import: createImport('init', 'metrics'),
    gzip: true,
  },
  {
    name: '@bugtrack/browser (incl. Logs)',
    path: 'packages/browser/build/npm/esm/prod/index.js',
    import: createImport('init', 'logger'),
    gzip: true,
  },
  {
    name: '@bugtrack/browser (incl. Metrics & Logs)',
    path: 'packages/browser/build/npm/esm/prod/index.js',
    import: createImport('init', 'metrics', 'logger'),
    gzip: true,
  },
  // React SDK (ESM)
  {
    name: '@bugtrack/react',
    path: 'packages/react/build/esm/index.js',
    import: createImport('init', 'ErrorBoundary'),
    ignore: ['react/jsx-runtime'],
    gzip: true,
  },
  {
    name: '@bugtrack/react (incl. Tracing)',
    path: 'packages/react/build/esm/index.js',
    import: createImport('init', 'ErrorBoundary', 'reactRouterV6BrowserTracingIntegration'),
    ignore: ['react/jsx-runtime'],
    gzip: true,
  },
  // Vue SDK (ESM)
  {
    name: '@bugtrack/vue',
    path: 'packages/vue/build/esm/index.js',
    import: createImport('init'),
    gzip: true,
  },
  {
    name: '@bugtrack/vue (incl. Tracing)',
    path: 'packages/vue/build/esm/index.js',
    import: createImport('init', 'browserTracingIntegration'),
    gzip: true,
  },
  // Svelte SDK (ESM)
  {
    name: '@bugtrack/svelte',
    path: 'packages/svelte/build/esm/index.js',
    import: createImport('init'),
    gzip: true,
  },
  // Effect SDK (ESM), measured with the parts of Effect it pulls in
  {
    name: '@bugtrack/effect (client)',
    path: 'packages/effect/build/esm/index.client.js',
    import: createImport('layer'),
    gzip: true,
  },
  {
    name: '@bugtrack/effect (client, incl. Tracing)',
    path: 'packages/effect/build/esm/index.client.js',
    import: createImport('layer', 'layerTracer'),
    gzip: true,
  },
  {
    name: '@bugtrack/effect (client, incl. Tracing, Logs, Metrics)',
    path: 'packages/effect/build/esm/index.client.js',
    import: createImport('layer', 'layerTracer', 'layerLogger', 'layerMetrics'),
    gzip: true,
  },
  // Remix 3 browser SDK (ESM)
  {
    // Every export, not a named import: Remix 3 has no bundler, so an app ships every byte of this
    // file. The budget is what keeps `src/v3/index.client.ts` a named list. One added
    // `export * from '@bugtrack/browser'` measures 134 KB here, and more on the wire, because a real app
    // has no bundler to shake it.
    name: '@bugtrack/remix (Remix 3 client bundle)',
    path: 'packages/remix/build/esm/v3/client-bundle.js',
    import: '*',
    gzip: true,
  },
  // Browser CDN bundles
  {
    name: 'CDN Bundle',
    path: createCDNPath('bundle.min.js'),
    gzip: true,
  },
  {
    name: 'CDN Bundle (incl. Tracing)',
    path: createCDNPath('bundle.tracing.min.js'),
    gzip: true,
  },
  {
    name: 'CDN Bundle (incl. Logs, Metrics)',
    path: createCDNPath('bundle.logs.metrics.min.js'),
    gzip: true,
  },
  {
    name: 'CDN Bundle (incl. Tracing, Logs, Metrics)',
    path: createCDNPath('bundle.tracing.logs.metrics.min.js'),
    gzip: true,
  },
  {
    name: 'CDN Bundle (incl. Replay, Logs, Metrics)',
    path: createCDNPath('bundle.replay.logs.metrics.min.js'),
    gzip: true,
  },
  {
    name: 'CDN Bundle (incl. Tracing, Replay)',
    path: createCDNPath('bundle.tracing.replay.min.js'),
    gzip: true,
  },
  {
    name: 'CDN Bundle (incl. Tracing, Replay, Logs, Metrics)',
    path: createCDNPath('bundle.tracing.replay.logs.metrics.min.js'),
    gzip: true,
  },
  {
    name: 'CDN Bundle (incl. Tracing, Replay, Feedback)',
    path: createCDNPath('bundle.tracing.replay.feedback.min.js'),
    gzip: true,
  },
  {
    name: 'CDN Bundle (incl. Tracing, Replay, Feedback, Logs, Metrics)',
    path: createCDNPath('bundle.tracing.replay.feedback.logs.metrics.min.js'),
    gzip: true,
  },
  // browser CDN bundles (non-gzipped)
  {
    name: 'CDN Bundle - uncompressed',
    path: createCDNPath('bundle.min.js'),
    gzip: false,
    brotli: false,
  },
  {
    name: 'CDN Bundle (incl. Tracing) - uncompressed',
    path: createCDNPath('bundle.tracing.min.js'),
    gzip: false,
    brotli: false,
  },
  {
    name: 'CDN Bundle (incl. Logs, Metrics) - uncompressed',
    path: createCDNPath('bundle.logs.metrics.min.js'),
    gzip: false,
    brotli: false,
  },
  {
    name: 'CDN Bundle (incl. Tracing, Logs, Metrics) - uncompressed',
    path: createCDNPath('bundle.tracing.logs.metrics.min.js'),
    gzip: false,
    brotli: false,
  },
  {
    name: 'CDN Bundle (incl. Replay, Logs, Metrics) - uncompressed',
    path: createCDNPath('bundle.replay.logs.metrics.min.js'),
    gzip: false,
    brotli: false,
  },
  {
    name: 'CDN Bundle (incl. Tracing, Replay) - uncompressed',
    path: createCDNPath('bundle.tracing.replay.min.js'),
    gzip: false,
    brotli: false,
  },
  {
    name: 'CDN Bundle (incl. Tracing, Replay, Logs, Metrics) - uncompressed',
    path: createCDNPath('bundle.tracing.replay.logs.metrics.min.js'),
    gzip: false,
    brotli: false,
  },
  {
    name: 'CDN Bundle (incl. Tracing, Replay, Feedback) - uncompressed',
    path: createCDNPath('bundle.tracing.replay.feedback.min.js'),
    gzip: false,
    brotli: false,
  },
  {
    name: 'CDN Bundle (incl. Tracing, Replay, Feedback, Logs, Metrics) - uncompressed',
    path: createCDNPath('bundle.tracing.replay.feedback.logs.metrics.min.js'),
    gzip: false,
    brotli: false,
  },
  // Next.js SDK (ESM)
  {
    name: '@bugtrack/nextjs (client)',
    path: 'packages/nextjs/build/esm/client/index.js',
    import: createImport('init'),
    ignore: ['next/router', 'next/constants'],
    gzip: true,
  },
  // SvelteKit SDK (ESM)
  {
    name: '@bugtrack/sveltekit (client)',
    path: 'packages/sveltekit/build/esm/client/index.js',
    import: createImport('init'),
    ignore: ['$app/stores'],
    gzip: true,
  },
  // Astro SDK (ESM). Vite 8 bundles with rolldown, which before 1.3.4 kept the web vitals code with tracing excluded.
  {
    name: '@bugtrack/astro (client) - rolldown, without tracing',
    path: 'packages/astro/build/esm/index.client.js',
    import: createImport('init'),
    gzip: true,
    define: {
      __BUGTRACK_TRACING__: false,
    },
  },
  // Core SDK subpath entry points (ESM)
  {
    name: '@bugtrack/core/server',
    path: 'packages/core/build/esm/server.js',
    import: '*',
    gzip: true,
  },
  {
    name: '@bugtrack/core/browser',
    path: 'packages/core/build/esm/browser.js',
    import: '*',
    gzip: true,
  },
  // Node SDK (ESM)
  {
    name: '@bugtrack/node',
    path: 'packages/node/build/esm/runtime/index.js',
    import: createImport('init'),
    ignore: [...builtinModules, ...nodePrefixedBuiltinModules],
    gzip: true,
  },
  {
    name: '@bugtrack/node (init, esbuild)',
    path: 'packages/node/build/esm/runtime/index.js',
    import: createImport('init'),
    bundler: 'esbuild',
    gzip: true,
    modifyEsbuildConfig: config => ({ ...config, platform: 'node', format: 'esm' }),
  },
  {
    name: '@bugtrack/node/import (ESM hook with diagnostics-channel injection)',
    path: ['packages/server-runtime-injection/build/esm/hook.js', 'packages/node/build/import-hook.mjs'],
    ignore: [...builtinModules, ...nodePrefixedBuiltinModules],
    gzip: true,
    modifyRolldownConfig: function (config) {
      // Both packages declare `sideEffects: false`, which would let the bundler
      // drop the side-effecting `--import` modules and report almost nothing.
      // Keep side effects so this measures what Node really loads. Only the
      // function form overrides `sideEffects` from package.json; `true` does not.
      config.treeshake = { moduleSideEffects: () => true };

      return config;
    },
  },
  {
    name: '@bugtrack/node - without tracing',
    path: 'packages/node/build/esm/runtime/index.js',
    import: createImport('initWithoutDefaultIntegrations', 'getDefaultIntegrationsWithoutPerformance'),
    gzip: true,
    ignore: [...builtinModules, ...nodePrefixedBuiltinModules],
    define: {
      __BUGTRACK_TRACING__: false,
    },
  },
  {
    name: '@bugtrack/node - without channel injection',
    path: 'packages/node/build/esm/runtime/index.js',
    import: createImport('init'),
    gzip: true,
    ignore: [...builtinModules, ...nodePrefixedBuiltinModules],
    define: {
      __BUGTRACK_CHANNEL_INJECTION__: false,
    },
  },
  // AWS SDK (ESM)
  {
    name: '@bugtrack/aws-serverless',
    path: 'packages/aws-serverless/build/npm/esm/index.js',
    import: createImport('init'),
    ignore: [...builtinModules, ...nodePrefixedBuiltinModules],
    gzip: true,
  },
  // Cloudflare SDK (ESM) - compressed, minified to match `wrangler deploy --dry-run --minify` output
  {
    name: '@bugtrack/cloudflare (withBugTrack) - minified',
    path: 'packages/cloudflare/build/esm/prod/index.js',
    import: createImport('withBugTrack', 'instrumentDurableObjectWithBugTrack', 'instrumentWorkflowWithBugTrack'),
    ignore: [...builtinModules, ...nodePrefixedBuiltinModules],
    gzip: false,
    brotli: false,
    // Wrangler bundles with esbuild
    bundler: 'esbuild',
    modifyEsbuildConfig: function (config) {
      config.keepNames = true;
      // Match wrangler's build settings
      config.conditions = ['workerd', 'worker', 'browser'];
      config.platform = 'browser';
      config.format = 'esm';

      return config;
    },
  },
  // Cloudflare SDK (ESM) - uncompressed, unminified to match `wrangler deploy --dry-run` output
  {
    name: '@bugtrack/cloudflare (withBugTrack)',
    path: 'packages/cloudflare/build/esm/prod/index.js',
    import: createImport('withBugTrack', 'instrumentDurableObjectWithBugTrack', 'instrumentWorkflowWithBugTrack'),
    ignore: [...builtinModules, ...nodePrefixedBuiltinModules],
    gzip: false,
    brotli: false,
    // Wrangler bundles with esbuild
    bundler: 'esbuild',
    modifyEsbuildConfig: function (config) {
      config.minify = false;
      config.minifyIdentifiers = false;
      config.minifySyntax = false;
      config.minifyWhitespace = false;
      config.keepNames = true;
      // Match wrangler's build settings
      config.conditions = ['workerd', 'worker', 'browser'];
      config.platform = 'browser';
      config.format = 'esm';

      return config;
    },
  },
  // Cloudflare SDK with an instrumented CommonJS package (`express`, `mysql`). `bugtrackCloudflareVitePlugin` makes such a
  // package `require` the orchestrion `diagnostics_channel` facade, so the Worker gets the CommonJS build of the facade
  // next to the ES module build of the SDK. Everything that the facade loads at runtime is added to the bundle.
  {
    name: '@bugtrack/cloudflare (withBugTrack, instrumented CommonJS package) - minified',
    path: [
      'packages/cloudflare/build/esm/prod/index.js',
      'packages/cloudflare/build/cjs/prod/orchestrion-diagnostics-channel.js',
    ],
    import: {
      'packages/cloudflare/build/esm/prod/index.js': createImport(
        'withBugTrack',
        'instrumentDurableObjectWithBugTrack',
        'instrumentWorkflowWithBugTrack',
      ),
      'packages/cloudflare/build/cjs/prod/orchestrion-diagnostics-channel.js': createImport('tracingChannel'),
    },
    ignore: [...builtinModules, ...nodePrefixedBuiltinModules],
    gzip: false,
    brotli: false,
    // Wrangler bundles with esbuild
    bundler: 'esbuild',
    modifyEsbuildConfig: function (config) {
      config.keepNames = true;
      // Match wrangler's build settings
      config.conditions = ['workerd', 'worker', 'browser'];
      config.platform = 'browser';
      config.format = 'esm';

      return config;
    },
  },
  // Next.js on Cloudflare Workers (ESM) - minified to match `wrangler deploy --dry-run --minify` output. An import of
  // `@bugtrack/node` in this entry more than doubles its size.
  {
    name: '@bugtrack/nextjs/cloudflare (withBugTrack) - minified',
    path: 'packages/nextjs/build/esm/cloudflare/index.js',
    import: createImport('withBugTrack'),
    ignore: [...builtinModules, ...nodePrefixedBuiltinModules],
    gzip: false,
    brotli: false,
    // Wrangler bundles with esbuild
    bundler: 'esbuild',
    modifyEsbuildConfig: function (config) {
      config.keepNames = true;
      // Match wrangler's build settings
      config.conditions = ['workerd', 'worker', 'browser'];
      config.platform = 'browser';
      config.format = 'esm';

      return config;
    },
  },
];

function createImport(...args) {
  return `{ ${args.join(', ')} }`;
}

function createCDNPath(name) {
  return `packages/browser/build/bundles/${name}`;
}
