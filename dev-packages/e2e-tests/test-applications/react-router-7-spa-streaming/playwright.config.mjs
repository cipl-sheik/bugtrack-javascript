import { getPlaywrightConfig } from '@bugtrack-internal/test-utils';

const config = getPlaywrightConfig({
  startCommand: `pnpm preview --port 3030`,
});

export default {
  ...config,
  workers: process.env.CI ? 4 : config.workers,
};
