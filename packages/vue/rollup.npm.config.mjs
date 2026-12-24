import { makeBaseNPMConfig, makeNPMConfigVariants } from '@bugtrack-internal/rollup-utils';

export default makeNPMConfigVariants(
  makeBaseNPMConfig({
    entrypoints: ['src/index.ts', 'src/tanstackrouter.ts'],
  }),
);
