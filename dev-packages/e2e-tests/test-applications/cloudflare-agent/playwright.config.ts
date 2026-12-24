import { getPlaywrightConfig } from '@bugtrack-internal/test-utils';

export default getPlaywrightConfig({
  port: 4173,
  startCommand: 'pnpm preview',
});
