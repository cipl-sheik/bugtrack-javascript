import * as os from 'node:os';
import {
  bunServerIntegration,
  getDefaultIntegrations as getBunDefaultIntegrations,
  makeFetchTransport,
  makeNodeTransport,
} from '@bugtrack/bun';
import type { Integration, Options } from '@bugtrack/core';
import { _INTERNAL_captureOptionsSetByUser, applySdkMetadata } from '@bugtrack/core';
import { init as initNode, type NodeClient } from '@bugtrack/bun';
import type { ElysiaOptions } from './types';

/** Get the default integrations for the Elysia SDK. */
export function getDefaultIntegrations(_options: Options): Integration[] {
  // Filter out bunServerIntegration
  // Elysia already produces an HTTP server span, so we don't need Bun's competing root span.
  return getBunDefaultIntegrations(_options).filter(i => i.name !== bunServerIntegration().name);
}

/**
 * Get the runtime name and version.
 */
function getRuntime(): { name: string; version: string } {
  if (typeof Bun !== 'undefined') {
    return { name: 'bun', version: Bun.version };
  }

  return { name: 'node', version: process.version };
}

/**
 * Initializes the BugTrack Elysia SDK.
 *
 * @example
 * ```javascript
 * import * as BugTrack from '@bugtrack/elysia';
 *
 * BugTrack.init({
 *   dsn: '__DSN__',
 *   tracesSampleRate: 1.0,
 * });
 * ```
 */
export function init(userOptions: ElysiaOptions = {}): NodeClient | undefined {
  const options = {
    ..._INTERNAL_captureOptionsSetByUser(userOptions),
    platform: 'javascript',
    runtime: getRuntime(),
    serverName: userOptions.serverName || global.process.env.BUGTRACK_NAME || os.hostname(),
  };

  applySdkMetadata(options, 'elysia', ['elysia', options.runtime.name]);

  options.transport = options.transport || (options.runtime.name === 'bun' ? makeFetchTransport : makeNodeTransport);

  if (options.defaultIntegrations === undefined) {
    options.defaultIntegrations = getDefaultIntegrations(options);
  }

  return initNode(options);
}
