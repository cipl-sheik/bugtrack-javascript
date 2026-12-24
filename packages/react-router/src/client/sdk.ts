import type { BrowserOptions } from '@bugtrack/browser';
import { init as browserInit } from '@bugtrack/browser';
import type { Client } from '@bugtrack/core';
import {
  _INTERNAL_captureOptionsSetByUser,
  applySdkMetadata,
  applyBrowserTunnelDefaults,
  consoleSandbox,
  GLOBAL_OBJ,
  setTag,
} from '@bugtrack/core';

const BROWSER_TRACING_INTEGRATION_ID = 'BrowserTracing';

// React Router inlines this context before the client entry runs, so it's there before `init`.
const GLOBAL_OBJ_WITH_ROUTER_CONTEXT = GLOBAL_OBJ as typeof GLOBAL_OBJ & {
  __reactRouterContext?: { basename?: string };
};

/**
 * Initializes the client side of the React Router SDK.
 */
export function init(userOptions: BrowserOptions): Client | undefined {
  const options = _INTERNAL_captureOptionsSetByUser(userOptions);

  // If BrowserTracing integration was passed to options, emit a warning
  if (options.integrations && Array.isArray(options.integrations)) {
    const hasBrowserTracing = options.integrations.some(
      integration => integration.name === BROWSER_TRACING_INTEGRATION_ID,
    );

    if (hasBrowserTracing) {
      consoleSandbox(() => {
        console.warn(
          'browserTracingIntegration is not fully compatible with @bugtrack/react-router. Please use reactRouterTracingIntegration instead.',
        );
      });
    }
  }

  // The managed tunnel is served under the app's `basename`, like every other route. A `basePath` the user set wins.
  options.tunnel = applyBrowserTunnelDefaults(options.tunnel, {
    basePath: GLOBAL_OBJ_WITH_ROUTER_CONTEXT.__reactRouterContext?.basename,
  });

  applySdkMetadata(options, 'react-router', ['react-router', 'browser']);

  const client = browserInit(options);

  setTag('runtime', 'browser');

  return client;
}
