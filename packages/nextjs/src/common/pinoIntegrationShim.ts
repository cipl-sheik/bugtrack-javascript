import { defineIntegration } from '@bugtrack/core';

/**
 * Shim for the edge build so named imports from `@bugtrack/nextjs` stay resolvable in
 * edge-compiled instrumentation modules. The real, Node-only implementation ships in the server build.
 *
 * See: https://github.com/bugtrack/bugtrack-javascript/issues/21317
 */
const _pinoIntegration = defineIntegration(() => {
  return {
    name: 'Pino',
  };
});

export const pinoIntegration = Object.assign(_pinoIntegration, {
  trackLogger(_logger: unknown): void {
    // no-op outside of Node
  },
  untrackLogger(_logger: unknown): void {
    // no-op outside of Node
  },
});
