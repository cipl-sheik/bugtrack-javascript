import { makeBaseNPMConfig, makeNPMConfigVariants } from '@bugtrack-internal/rollup-utils';

export default makeNPMConfigVariants(
  makeBaseNPMConfig({
    entrypoints: ['src/index.ts'],
    packageSpecificConfig: {
      output: {
        exports: 'named',
      },
    },
  }),
);
