import { makeBaseBundleConfig, makeBundleConfigVariants } from '@bugtrack-internal/rollup-utils';

const baseBundleConfig = makeBaseBundleConfig({
  bundleType: 'addon',
  entrypoints: ['src/index.ts'],
  licenseTitle: '@bugtrack/replay-canvas',
  outputFileBase: () => 'bundles/replay-canvas',
});

const builds = makeBundleConfigVariants(baseBundleConfig);

export default builds;
