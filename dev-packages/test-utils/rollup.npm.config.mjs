import { makeBaseNPMConfig, makeNPMConfigVariants } from '@bugtrack-internal/rollup-utils';

export default makeNPMConfigVariants(
  makeBaseNPMConfig({
    entrypoints: [
      'src/index.ts',
      'src/cli.ts',
      'src/cloudflare.ts',
      'src/tunnel-suite.ts',
      'src/with-mock-bugtrack-sourcemaps-server.ts',
    ],
    packageSpecificConfig: {
      output: {
        // set exports to 'named' or 'auto' so that rollup doesn't warn
        exports: 'named',
        preserveModules: false,
      },
    },
  }),
);
