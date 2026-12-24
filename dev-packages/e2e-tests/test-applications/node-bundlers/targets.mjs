// Each target bundles the shared workload with one bundler and the BugTrack plugin of one SDK into
// `dist/<name>/dist/<variant>`, the layout `assertBundlerInstrumentation` reads.
export const TARGETS = [
  { name: 'esbuild', bundler: 'esbuild', sdk: '@bugtrack/node', entry: 'entry.mjs' },
  { name: 'rollup', bundler: 'rollup', sdk: '@bugtrack/node', entry: 'entry.mjs' },
  { name: 'rolldown', bundler: 'rolldown', sdk: '@bugtrack/node', entry: 'entry.mjs' },
  { name: 'vite', bundler: 'vite', sdk: '@bugtrack/node', entry: 'entry.mjs' },
  { name: 'webpack', bundler: 'webpack', sdk: '@bugtrack/node', entry: 'entry.mjs' },
  {
    name: 'aws-serverless-esbuild',
    bundler: 'esbuild',
    sdk: '@bugtrack/aws-serverless',
    entry: 'entry-aws-serverless.mjs',
  },
];
