import type { Integration } from '@bugtrack/core';
import { defineIntegration } from '@bugtrack/core';
import { browserTracingIntegration as originalBrowserTracingIntegration } from '@bugtrack/svelte';
// The `bugtrackSvelteKit()` Vite plugin redirects this to the Svelte 4 or Svelte 5 variant per Kit
// version; without the plugin it resolves via `exports` to the Svelte 4 variant, so builds don't break.
import { instrumentSvelteKitTracing } from '@bugtrack/sveltekit/browser-tracing-variant';

function _browserTracingIntegration(
  options: Parameters<typeof originalBrowserTracingIntegration>[0] = {},
): Integration {
  const integration = {
    ...originalBrowserTracingIntegration({
      ...options,
      instrumentNavigation: false,
      instrumentPageLoad: false,
    }),
  };

  return {
    ...integration,
    afterAllSetup: client => {
      integration.afterAllSetup(client);
      instrumentSvelteKitTracing(client, options);
    },
  };
}

/**
 * Traces pageloads and navigations in SvelteKit apps, with spans named after the route.
 */
export const browserTracingIntegration: typeof _browserTracingIntegration =
  defineIntegration(_browserTracingIntegration);
