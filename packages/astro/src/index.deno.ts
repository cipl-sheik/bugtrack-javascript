import { _INTERNAL_captureOptionsSetByUser } from '@bugtrack/core';
import { fetchIntegration } from '@bugtrack/deno';
import type { NodeClient, NodeOptions } from '@bugtrack/node';
import { init as initServer } from './server/sdk';

// oxlint-disable-next-line typescript/no-deprecated
export { default } from './index.server';
export * from './index.server';

/** Inits the BugTrack Astro SDK on Deno, with the integrations of `@bugtrack/deno` for what Deno does differently. */
export function init(options: NodeOptions): NodeClient | undefined {
  const userOptions = _INTERNAL_captureOptionsSetByUser(options);
  const userIntegrations = userOptions.integrations;
  return initServer({
    runtime: { name: 'deno', version: process.versions.deno },
    ...userOptions,
    integrations: defaults => {
      const integrations = [
        // The `fetch` of Deno is not undici.
        ...defaults.filter(integration => integration.name !== 'NodeFetch'),
        fetchIntegration(),
      ];
      return typeof userIntegrations === 'function'
        ? userIntegrations(integrations)
        : [...integrations, ...(userIntegrations || [])];
    },
  });
}
