import type { Client } from '@bugtrack/core';
import { _INTERNAL_captureOptionsSetByUser, applySdkMetadata } from '@bugtrack/core';
import type { BrowserOptions as ReactBrowserOptions } from '@bugtrack/react';
import { getDefaultIntegrations as getReactDefaultIntegrations, init as initReactSDK } from '@bugtrack/react';
import { applyTunnelRouteOption } from './tunnelRoute';

/**
 * Initializes the TanStack Start React SDK
 *
 * @param options Configuration options for the SDK.
 */
export function init(options: ReactBrowserOptions): Client | undefined {
  const bugtrackOptions: ReactBrowserOptions = {
    defaultIntegrations: [...getReactDefaultIntegrations(options)],
    ..._INTERNAL_captureOptionsSetByUser(options),
  };

  applyTunnelRouteOption(bugtrackOptions);
  applySdkMetadata(bugtrackOptions, 'tanstackstart-react', ['tanstackstart-react', 'react']);

  bugtrackOptions.ignoreSpans = [
    ...(bugtrackOptions.ignoreSpans || []),
    /\/node_modules\//,
    /\/favicon\.ico/,
    /\/@id\//,
    /\/@react-refresh/,
    /\/@tanstack-start\//,
    /\/@fs\//,
    /\/@vite\//,
  ];

  return initReactSDK(bugtrackOptions);
}
