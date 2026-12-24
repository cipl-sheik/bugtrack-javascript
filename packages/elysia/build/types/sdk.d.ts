import type { Integration, Options } from '@bugtrack/core';
import { type NodeClient } from '@bugtrack/bun';
import type { ElysiaOptions } from './types';
/** Get the default integrations for the Elysia SDK. */
export declare function getDefaultIntegrations(_options: Options): Integration[];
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
export declare function init(userOptions?: ElysiaOptions): NodeClient | undefined;
//# sourceMappingURL=sdk.d.ts.map