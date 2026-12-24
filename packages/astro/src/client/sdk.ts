import type { BrowserOptions } from '@bugtrack/browser';
import { getDefaultIntegrations as getBrowserDefaultIntegrations, init as initBrowserSdk } from '@bugtrack/browser';
import type { Client, Integration } from '@bugtrack/core';
import { _INTERNAL_captureOptionsSetByUser, applySdkMetadata } from '@bugtrack/core';
import { applyAstroTunnelOptions } from '../tunnel';
import { browserTracingIntegration } from './browserTracingIntegration';
import { createAstroRouteProvider } from './routeProvider';

// Tree-shakable guard to remove all code related to tracing
declare const __BUGTRACK_TRACING__: boolean;

/**
 * Initialize the client side of the BugTrack Astro SDK.
 *
 * @param options Configuration options for the SDK.
 */
export function init(options: BrowserOptions): Client | undefined {
  const opts = {
    defaultIntegrations: getDefaultIntegrations(options),
    // The middleware injects the route into the document, so route parameterization works from `init` on,
    // even with tracing disabled.
    routeProvider: createAstroRouteProvider(),
    ..._INTERNAL_captureOptionsSetByUser(options),
  };

  applySdkMetadata(opts, 'astro', ['astro', 'browser']);
  applyAstroTunnelOptions(opts);

  return initBrowserSdk(opts);
}

function getDefaultIntegrations(options: BrowserOptions): Integration[] {
  // This evaluates to true unless __BUGTRACK_TRACING__ is text-replaced with "false",
  // in which case everything inside will get tree-shaken away
  if (typeof __BUGTRACK_TRACING__ === 'undefined' || __BUGTRACK_TRACING__) {
    return [...getBrowserDefaultIntegrations(options), browserTracingIntegration()];
  } else {
    return getBrowserDefaultIntegrations(options);
  }
}
