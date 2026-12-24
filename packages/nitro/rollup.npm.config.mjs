import { makeBaseNPMConfig, makeNPMConfigVariants, makeOrchestrionLoader } from '@bugtrack-internal/rollup-utils';

export default [
  ...makeNPMConfigVariants(
    makeBaseNPMConfig({
      entrypoints: ['src/index.ts'],
      packageSpecificConfig: {
        external: [/^nitro/, /^srvx/, /^@bugtrack\/opentelemetry/],
      },
    }),
    { emitCjs: false },
  ),
  ...makeOrchestrionLoader('./build'),
];
