import type { Client } from '@bugtrack/core';
import { _INTERNAL_captureOptionsSetByUser, applySdkMetadata } from '@bugtrack/core';
import { init as reactInit } from '@bugtrack/react';
import type { GatsbyOptions } from './utils/types';

/**
 * Inits the BugTrack Gatsby SDK.
 */
export function init(options: GatsbyOptions): Client | undefined {
  applySdkMetadata(options, 'gatsby');
  return reactInit({
    ..._INTERNAL_captureOptionsSetByUser(options),
  });
}
