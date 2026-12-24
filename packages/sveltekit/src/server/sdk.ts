import { _INTERNAL_captureOptionsSetByUser, applySdkMetadata } from '@bugtrack/core';
import type { NodeClient, NodeOptions } from '@bugtrack/node';
import { getDefaultIntegrations as getDefaultNodeIntegrations, init as initNodeSdk } from '@bugtrack/node';
import { vercelCronsIntegration } from '@bugtrack/server-utils';
import { rewriteFramesIntegration } from '../server-common/integrations/rewriteFramesIntegration';
import { svelteKitSpansIntegration } from '../server-common/integrations/svelteKitSpans';
import { httpIntegration } from './integrations/http';

/**
 * Initialize the Server-side BugTrack SDK
 * @param options
 */
export function init(options: NodeOptions): NodeClient | undefined {
  const defaultIntegrations = [
    ...getDefaultNodeIntegrations(options).filter(integration => integration.name !== 'Http'),
    rewriteFramesIntegration(),
    httpIntegration(),
    svelteKitSpansIntegration(),
    vercelCronsIntegration(),
  ];

  const opts = {
    defaultIntegrations,
    // SvelteKit emits its own OpenTelemetry spans, so it defaults to registering the BugTrack tracer
    // provider (unlike most Node-based SDKs). A user-provided value still overrides this via `...options`.
    enableOpenTelemetrySetup: true,
    ..._INTERNAL_captureOptionsSetByUser(options),
  };

  applySdkMetadata(opts, 'sveltekit', ['sveltekit', 'node']);

  return initNodeSdk(opts);
}
