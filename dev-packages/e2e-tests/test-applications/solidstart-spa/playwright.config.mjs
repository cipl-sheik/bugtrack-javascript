import { getPlaywrightConfig } from '@bugtrack-internal/test-utils';

const config = getPlaywrightConfig({
  startCommand: 'pnpm start:import',
});

export default config;
