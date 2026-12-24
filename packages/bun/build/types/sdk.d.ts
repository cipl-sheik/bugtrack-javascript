import type { Integration, Options } from '@bugtrack/core';
import type { NodeClient } from '@bugtrack/node';
import type { BunOptions } from './types';
/** Get the default integrations for the Bun SDK, excluding performance integrations. */
export declare function getDefaultIntegrationsWithoutPerformance(): Integration[];
/** Get the default integrations for the Bun SDK. */
export declare function getDefaultIntegrations(options: Options): Integration[];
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
export declare function init(userOptions?: BunOptions): NodeClient | undefined;
/**
 * Initialize BugTrack for Bun, without any integrations added by default.
 */
export declare function initWithoutDefaultIntegrations(userOptions?: BunOptions): NodeClient | undefined;
//# sourceMappingURL=sdk.d.ts.map