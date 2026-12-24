import { makeBaseNPMConfig, makeNPMConfigVariants } from '@bugtrack-internal/rollup-utils';

const baseConfig = makeBaseNPMConfig({
  entrypoints: ['src/index.server.ts', 'src/index.client.ts'],
  packageSpecificConfig: {
    output: {
      preserveModulesRoot: 'src',
    },
  },
});

const defaultExternal = baseConfig.external;
const isDefaultExternal =
  typeof defaultExternal === 'function' ? defaultExternal : id => (defaultExternal || []).includes(id);
baseConfig.external = id => {
  if (isDefaultExternal(id)) {
    return true;
  }

  if (id === 'effect' || id.startsWith('effect/') || id.startsWith('@bugtrack/')) {
    return true;
  }

  return false;
};

export default makeNPMConfigVariants(baseConfig);
