import type { Client, Integration } from '@bugtrack/core';
import { _INTERNAL_captureOptionsSetByUser, applySdkMetadata } from '@bugtrack/core';
import type { BrowserOptions } from '@bugtrack/solid';
import { applyTunnelBasePath } from '../common/tunnel';
import {
  browserTracingIntegration,
  getDefaultIntegrations as getDefaultSolidIntegrations,
  init as initSolidSDK,
} from '@bugtrack/solid';

// Treeshakable guard to remove all code related to tracing
declare const __BUGTRACK_TRACING__: boolean;

/**
 * Initializes the client side of the Solid Start SDK.
 */
export function init(options: BrowserOptions): Client | undefined {
  const opts = {
    defaultIntegrations: getDefaultIntegrations(options),
    ..._INTERNAL_captureOptionsSetByUser(options),
  };

  applyTunnelBasePath(opts);
  applySdkMetadata(opts, 'solidstart', ['solidstart', 'solid']);

  return initSolidSDK(opts);
}

function getDefaultIntegrations(options: BrowserOptions): Integration[] {
  const integrations = getDefaultSolidIntegrations(options);

  // This evaluates to true unless __BUGTRACK_TRACING__ is text-replaced with "false",
  // in which case everything inside will get tree-shaken away
  if (typeof __BUGTRACK_TRACING__ === 'undefined' || __BUGTRACK_TRACING__) {
    // We add the default BrowserTracingIntegration here always.
    // We can do this, even if `solidRouterBrowserTracingIntegration` is
    // supplied as integration in `init` by users because it will win
    // over the default integration by virtue of having the same
    // `BrowserTracing` integration name and being added later.
    integrations.push(browserTracingIntegration());
  }

  return integrations;
}
