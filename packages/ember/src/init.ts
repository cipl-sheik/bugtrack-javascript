import * as BugTrack from '@bugtrack/browser';
import { applySdkMetadata } from '@bugtrack/core';

import type { BrowserOptions } from '@bugtrack/browser';
import type { Client } from '@bugtrack/core';

/**
 * Initialize the BugTrack SDK for Ember.
 *
 * This should be called early in your application's startup, typically in app/app.ts
 * before your Application class is defined.
 *
 * @param config - BugTrack browser options
 * @returns The BugTrack client instance
 *
 * @example
 * ```typescript
 * import * as BugTrack from '@bugtrack/ember';
 *
 * BugTrack.init({
 *   dsn: 'YOUR_DSN_HERE',
 *   tracesSampleRate: 1.0,
 * });
 * ```
 */
export function init(config?: BrowserOptions): Client | undefined {
  const initConfig = { ...config };

  applySdkMetadata(initConfig, 'ember');

  return BugTrack.init(initConfig);
}
