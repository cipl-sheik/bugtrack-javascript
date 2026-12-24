import type { Client, Integration } from '@bugtrack/core';
import { _INTERNAL_captureOptionsSetByUser, applySdkMetadata } from '@bugtrack/core';
import type { NodeOptions } from '@bugtrack/node';
import { contextLinesIntegration, init as initNode, linkedErrorsIntegration } from '@bugtrack/node';

/**
 * Only the integrations needed to enrich captured errors with source context and `cause` chains.
 * Node's auto-instrumentation defaults are left out because `Tracer` records Effect's own spans.
 */
export function getDefaultIntegrations(): Integration[] {
  return [contextLinesIntegration(), linkedErrorsIntegration()];
}

/**
 * Initializes the BugTrack Effect SDK for Node.js servers.
 *
 * @param options - Configuration options for the SDK
 * @returns The initialized BugTrack client, or undefined if initialization failed
 */
export function init(options: NodeOptions): Client | undefined {
  const opts = {
    ..._INTERNAL_captureOptionsSetByUser(options),
    defaultIntegrations: options.defaultIntegrations ?? getDefaultIntegrations(),
  };

  applySdkMetadata(opts, 'effect', ['effect', 'node']);

  return initNode(opts);
}
