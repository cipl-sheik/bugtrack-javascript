import { getPlaywrightConfig } from '@bugtrack-internal/test-utils';

const config = getPlaywrightConfig({
  startCommand: `pnpm start`,
});

export default {
  ...config,
  globalSetup: './global-setup.mjs',
  globalTeardown: './global-teardown.mjs',
};
