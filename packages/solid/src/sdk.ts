import type { BrowserOptions } from '@bugtrack/browser';
import { init as browserInit } from '@bugtrack/browser';
import type { Client } from '@bugtrack/core';
import { _INTERNAL_captureOptionsSetByUser, applySdkMetadata } from '@bugtrack/core';

/**
 * Initializes the Solid SDK
 */
export function init(options: BrowserOptions): Client | undefined {
  const opts = {
    ..._INTERNAL_captureOptionsSetByUser(options),
  };

  applySdkMetadata(opts, 'solid');

  return browserInit(opts);
}
