import type { BrowserOptions } from '@bugtrack/browser';
import { init as initBrowser } from '@bugtrack/browser';
import type { Client } from '@bugtrack/core';
import { _INTERNAL_captureOptionsSetByUser, applySdkMetadata } from '@bugtrack/core';

/**
 * Initializes the BugTrack Effect SDK for browser clients.
 *
 * @param options - Configuration options for the SDK
 * @returns The initialized BugTrack client, or undefined if initialization failed
 */
export function init(options: BrowserOptions): Client | undefined {
  const opts = {
    ..._INTERNAL_captureOptionsSetByUser(options),
  };

  applySdkMetadata(opts, 'effect', ['effect', 'browser']);

  return initBrowser(opts);
}
