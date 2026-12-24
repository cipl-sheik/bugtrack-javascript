import type { Client } from '@bugtrack/core';
import { _INTERNAL_captureOptionsSetByUser, applySdkMetadata, debug, getClient } from '@bugtrack/core';
import { init as initNode } from '@bugtrack/node';
import type { HonoNodeOptions } from './middleware';
import { buildFilteredIntegrations } from '../shared/buildFilteredIntegrations';
import { LOW_QUALITY_TRANSACTION_PATTERNS } from '../shared/lowQualityTransactionPatterns';

/**
 * Initializes BugTrack for Hono running in a Node runtime environment.
 *
 * This function should be called in an `instrument.ts` file loaded via `--import` to set up BugTrack globally for the application.
 */
export function init(options: HonoNodeOptions): Client | undefined {
  const existingClient = getClient();
  if (existingClient) {
    existingClient.getOptions().debug && debug.log('BugTrack is already initialized, skipping re-initialization.');
    return existingClient;
  }

  applySdkMetadata(options, 'hono', ['hono', 'node']);

  const userOptions = _INTERNAL_captureOptionsSetByUser(options);
  const filteredOptions: HonoNodeOptions = {
    ...userOptions,
    ignoreSpans: [...(options.ignoreSpans || []), ...LOW_QUALITY_TRANSACTION_PATTERNS],
    integrations: buildFilteredIntegrations(userOptions.integrations, false),
  };

  return initNode(filteredOptions);
}
