import type { Client, Integration } from '@bugtrack/core';
import { _INTERNAL_captureOptionsSetByUser, applySdkMetadata } from '@bugtrack/core';
import type { BrowserOptions } from '@bugtrack/svelte';
import { getDefaultIntegrations as getDefaultSvelteIntegrations, init as initSvelteSdk, WINDOW } from '@bugtrack/svelte';
import { applyTunnelBasePath } from '../common/tunnel';
import { browserTracingIntegration as svelteKitBrowserTracingIntegration } from './browserTracingIntegration';

type WindowWithBugTrackFetchProxy = typeof WINDOW & {
  _bugtrackFetchProxy?: typeof fetch;
};

// Treeshakable guard to remove all code related to tracing
declare const __BUGTRACK_TRACING__: boolean;

/**
 * Initialize the client side of the BugTrack SvelteKit SDK.
 *
 * @param options Configuration options for the SDK.
 */
export function init(options: BrowserOptions): Client | undefined {
  const opts = {
    defaultIntegrations: getDefaultIntegrations(options),
    ..._INTERNAL_captureOptionsSetByUser(options),
  };

  applySdkMetadata(opts, 'sveltekit', ['sveltekit', 'svelte']);
  applyTunnelBasePath(opts);

  // 1. Switch window.fetch to our fetch proxy we injected earlier
  const actualFetch = switchToFetchProxy();

  // 2. Initialize the SDK which will instrument our proxy
  const client = initSvelteSdk(opts);

  // 3. Restore the original fetch now that our proxy is instrumented
  if (actualFetch) {
    restoreFetch(actualFetch);
  }

  return client;
}

function getDefaultIntegrations(options: BrowserOptions): Integration[] | undefined {
  // This evaluates to true unless __BUGTRACK_TRACING__ is text-replaced with "false",
  // in which case everything inside will get tree-shaken away
  if (typeof __BUGTRACK_TRACING__ === 'undefined' || __BUGTRACK_TRACING__) {
    return [...getDefaultSvelteIntegrations(options), svelteKitBrowserTracingIntegration()];
  }

  return getDefaultSvelteIntegrations(options);
}

/**
 * During server-side page load, we injected a <script> that wraps `window.fetch` so that
 * before a `fetch` call is forwarded to the original `window.fetch`, a function we control
 * is also invoked. This function is put onto the global object (`window._bugtrackFetchProxy`)
 * so that we can access it here.
 *
 * In this function we briefly set our fetch proxy as `window.fetch` so that the SDK can
 * instrument it.
 *
 * After initializing the SDK, `restoreFetch` must be called to put back whatever was on `window.fetch` before.
 *
 * @see ../server/handle.ts (https://github.com/bugtrack/bugtrack-javascript/blob/8d92180c900c2ac98fd127d53703a415c1f191dd/packages/sveltekit/src/server/handle.ts#L60-L81)
 *
 * @returns the function that was previously on `window.fetch`.
 */
function switchToFetchProxy(): typeof fetch | undefined {
  const globalWithBugTrackFetchProxy: WindowWithBugTrackFetchProxy = WINDOW;

  // eslint-disable-next-line @typescript-eslint/unbound-method
  const actualFetch = globalWithBugTrackFetchProxy.fetch;

  if (globalWithBugTrackFetchProxy._bugtrackFetchProxy && actualFetch) {
    globalWithBugTrackFetchProxy.fetch = globalWithBugTrackFetchProxy._bugtrackFetchProxy;
    return actualFetch;
  }
  return undefined;
}

/**
 * Restores the function @param actualFetch to `window.fetch`
 * and puts our fetch proxy back onto `window._bugtrackFetchProxy`.
 */
function restoreFetch(actualFetch: typeof fetch): void {
  const globalWithBugTrackFetchProxy: WindowWithBugTrackFetchProxy = WINDOW;

  // eslint-disable-next-line @typescript-eslint/unbound-method
  globalWithBugTrackFetchProxy._bugtrackFetchProxy = globalWithBugTrackFetchProxy.fetch;
  globalWithBugTrackFetchProxy.fetch = actualFetch;
}
