import type { Client, Integration, Options } from '@bugtrack/core';
import type { DenoOptions } from './types';
/** Get the default integrations for the Deno SDK, excluding performance integrations. */
export declare function getDefaultIntegrationsWithoutPerformance(): Integration[];
/** Get the default integrations for the Deno SDK. */
export declare function getDefaultIntegrations(options: Options): Integration[];
/**
 * The BugTrack Deno SDK Client.
 *
 * To use this SDK, call the {@link init} function as early as possible in the
 * main entry module. To set context information or send manual events, use the
 * provided methods.
 *
 * @example
 * ```
 *
 * import { init } from 'npm:@bugtrack/deno';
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
 * import { addBreadcrumb } from 'npm:@bugtrack/deno';
 * addBreadcrumb({
 *   message: 'My Breadcrumb',
 *   // ...
 * });
 * ```
 *
 * @example
 * ```
 *
 * import * as BugTrack from 'npm:@bugtrack/deno';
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
 * @see {@link DenoOptions} for documentation on configuration options.
 */
export declare function init(options?: DenoOptions): Client;
/**
 * Initialize BugTrack for Deno, without any integrations added by default.
 */
export declare function initWithoutDefaultIntegrations(options?: DenoOptions): Client;
