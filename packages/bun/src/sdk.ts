import * as os from 'node:os';
import type { Integration, Options } from '@bugtrack/core';
import {
  _INTERNAL_captureOptionsSetByUser,
  applySdkMetadata,
  conversationIdIntegration,
  dedupeIntegration,
  eventFiltersIntegration,
  functionToStringIntegration,
  hasSpansEnabled,
  linkedErrorsIntegration,
  requestDataIntegration,
} from '@bugtrack/core';
import type { NodeClient } from '@bugtrack/node';
import {
  consoleIntegration,
  contextLinesIntegration,
  httpIntegration,
  init as initNode,
  modulesIntegration,
  nodeContextIntegration,
  onUncaughtExceptionIntegration,
  onUnhandledRejectionIntegration,
  processSessionIntegration,
  systemErrorIntegration,
} from '@bugtrack/node';
import { bunServerIntegration } from './integrations/bunserver';
import { fetchIntegration } from './integrations/fetch';
import { makeFetchTransport } from './transports';
import type { BunOptions } from './types';
import { bunHttpServerIntegration } from './integrations/bunHttpServer';
import { getErrorIntegrations, getTracingIntegrations } from '@bugtrack/server-utils';
import { registerBunRuntimeInjection } from '@bugtrack/server-runtime-injection/bun';

declare const __BUGTRACK_CHANNEL_INJECTION__: boolean | undefined;

/**
 * The tracing integrations for bun, added whenever spans are enabled. Most of them listen on
 * the orchestrion diagnostics channels, which only exist when the app is built with
 * `@bugtrack/bun/plugin`, or runs in `bun run` on Bun 1.5 or later. Otherwise, those
 * integrations stay installed but create no spans.
 */
function getPerformanceIntegrations(options: Options): Integration[] {
  if (!hasSpansEnabled(options)) {
    return [];
  }

  return getTracingIntegrations();
}

/** Get the default integrations for the Bun SDK, excluding performance integrations. */
export function getDefaultIntegrationsWithoutPerformance(): Integration[] {
  // Return a fresh array on each call so callers can safely mutate the result.
  return [
    // Common
    eventFiltersIntegration(),
    functionToStringIntegration(),
    linkedErrorsIntegration(),
    dedupeIntegration(),
    requestDataIntegration(),
    systemErrorIntegration(),
    conversationIdIntegration(),
    // Native Wrappers
    consoleIntegration(),
    httpIntegration(),
    fetchIntegration(),
    // Global Handlers
    onUncaughtExceptionIntegration(),
    onUnhandledRejectionIntegration(),
    // Event Info
    contextLinesIntegration(),
    nodeContextIntegration(),
    modulesIntegration(),
    processSessionIntegration(),
    // Framework-level integrations. These are not performance-only: they also handle error capture, so
    // they are added by default rather than gated behind tracing
    ...getErrorIntegrations(),
    // Bun Specific
    bunServerIntegration(),
    bunHttpServerIntegration(),
  ];
}

/** Get the default integrations for the Bun SDK. */
export function getDefaultIntegrations(options: Options): Integration[] {
  return [...getDefaultIntegrationsWithoutPerformance(), ...getPerformanceIntegrations(options)];
}

/**
 * The BugTrack Bun SDK Client.
 *
 * To use this SDK, call the {@link init} function as early as possible in the
 * main entry module. To set context information or send manual events, use the
 * provided methods.
 *
 * @example
 * ```
 *
 * const { init } = require('@bugtrack/bun');
 *
 * init({
 *   dsn: '__DSN__',
 *   // ...
 * });
 * ```
 *
 * @example
 * ```
 *
 * const { addBreadcrumb } = require('@bugtrack/node');
 * addBreadcrumb({
 *   message: 'My Breadcrumb',
 *   // ...
 * });
 * ```
 *
 * @example
 * ```
 *
 * const BugTrack = require('@bugtrack/node');
 * BugTrack.captureMessage('Hello, world!');
 * BugTrack.captureException(new Error('Good bye'));
 * BugTrack.captureEvent({
 *   message: 'Manual',
 *   stacktrace: [
 *     // ...
 *   ],
 * });
 * ```
 *
 * @see {@link BunOptions} for documentation on configuration options.
 */
export function init(userOptions: BunOptions = {}): NodeClient | undefined {
  return _init(userOptions, getDefaultIntegrations);
}

/**
 * Initialize BugTrack for Bun, without any integrations added by default.
 */
export function initWithoutDefaultIntegrations(userOptions: BunOptions = {}): NodeClient | undefined {
  return _init(userOptions, () => []);
}

/**
 * Internal initialization function.
 */
function _init(
  userOptions: BunOptions = {},
  getDefaultIntegrationsImpl: (options: Options) => Integration[],
): NodeClient | undefined {
  applySdkMetadata(userOptions, 'bun');

  const options = {
    ..._INTERNAL_captureOptionsSetByUser(userOptions),
    platform: 'javascript',
    runtime: userOptions.runtime || { name: 'bun', version: typeof Bun !== 'undefined' ? Bun.version : 'unknown' },
    serverName: userOptions.serverName || global.process.env.BUGTRACK_NAME || os.hostname(),
  };

  options.transport = options.transport || makeFetchTransport;

  if (options.defaultIntegrations === undefined) {
    options.defaultIntegrations = getDefaultIntegrationsImpl(options);
  }

  // Before `initNode()`, whose client would otherwise find no Node module hooks on Bun and mark
  // runtime injection unavailable.
  if (
    (typeof __BUGTRACK_CHANNEL_INJECTION__ === 'undefined' || __BUGTRACK_CHANNEL_INJECTION__) &&
    options.enableRuntimeChannelInjection !== false
  ) {
    registerBunRuntimeInjection();
  }

  return initNode(options);
}
