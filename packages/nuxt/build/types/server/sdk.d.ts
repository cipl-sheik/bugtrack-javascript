import type { Client, EventProcessor } from '@bugtrack/core';
import type { BugTrackNuxtServerOptions } from '../common/types';
/**
 * Initializes the server-side of the Nuxt SDK
 *
 * @param options Configuration options for the SDK.
 */
export declare function init(options: BugTrackNuxtServerOptions): Client | undefined;
/**
 * The browser devtools try to get the source maps, but as client source maps may not be available there is going to be an error (no problem for the application though).
 *
 * Only exported for testing
 */
export declare function clientSourceMapErrorFilter(options: BugTrackNuxtServerOptions): EventProcessor;
//# sourceMappingURL=sdk.d.ts.map