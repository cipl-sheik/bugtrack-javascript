import { getPlaywrightConfig, getRuntime } from '@bugtrack-internal/test-utils';

const startCommands = {
  node: 'pnpm start',
  bun: 'pnpm start:bun',
  deno: 'pnpm start:deno',
  cloudflare: 'pnpm start:cloudflare',
};

export default getPlaywrightConfig({
  startCommand: startCommands[getRuntime()],
});
